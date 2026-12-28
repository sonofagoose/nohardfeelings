// One pretend person's head. It gets what their own phone shows them and nothing else, and it comes back with the one thing they do next:
//   { do }       a tap, the same as anybody else's
//   { say, to }  something they say out loud
//   { over }     whose name they're holding the Knife over
// or nothing at all. In one room they talk, the way people do, and their phones only do what phones are for: a note, a vote, a favor, the Knife, or a Receipt drop.
// b is what they're like and what they remember. cue is what practice would like them to do, if it would like anything (practice.js).
import { SIDE, has, isT, notes } from './words.js'
import { SAY } from './people.js'
import { SEC, HOUR } from './clock.js'

export function think(v, mail, b, { rnd, free = true, lull = false, used = [], cue = {} }) {
  const r = v.round, now = v.now, id = v.you.id
  if (!r || !STAGE[v.stage]) return null
  if (b.round?.n !== r.n) b.round = { n: r.n, at: now, thanked: {} }

  const one = (l) => l[Math.floor(rnd() * l.length)], person = Object.fromEntries(v.people.map((p) => [p.id, p])), others = v.people.filter((p) => p.id !== id && !p.left)
  const on = (s) => v.people.filter((p) => p.alive && p.side === s).map((p) => p.id), nm = (x) => SIDE[x] || person[x]?.name
  const long = v.pace === 'days', live = !long && v.pace !== 'slow'
  // With sides up, "you" is you or your side. What they think of a side is what they think of the people on it.
  const my = v.you.alive ? v.you.side : null, ours = (x) => x === id || (!!my && x === my)
  const likes = (x) => { if (!isT(x)) return (b.like[x] ??= rnd() * 2 - 1); const l = on(x).filter((y) => y !== id); return l.length ? l.reduce((n, y) => n + likes(y), 0) / l.length : 0 }
  const warm = (x, by) => { b.like[x] = likes(x) + by }
  const best = (l) => l.slice().sort((x, y) => likes(y) - likes(x))[0]
  // whoever they like least, out of the ones it'd better be, if anybody's said
  const worst = (l, better) => { const from = better ? l.filter((x) => better.includes(x)) : []; return (from.length ? from : l).slice().sort((x, y) => likes(x) - likes(y))[0] }
  // A line for the moment, about the people it's about, and never one you've just heard.
  const line = (k, names = {}, from = SAY[k]) => { const fits = from.filter((l) => (l.match(/\{\w\}/g) || []).every((m) => names[m[1]])), fresh = fits.filter((x) => !used.includes(x)), t = one(fresh.length ? fresh : fits.length ? fits : ['Hm.']); used.push(t); return t.replace(/\{(\w)\}/g, (_, c) => names[c]) }
  const about = (ids) => { const [x, y] = ids.slice().sort(() => rnd() - 0.5).map(nm); return ids.length > 2 ? { a: x } : { a: x, b: y } }
  // Out loud if they'd hear it. If somebody's all over the house, or somewhere else, it goes in a note.
  const hears = (to) => live && !person[id].far && (to === 'all' ? !others.some((p) => !p.pretend && p.far) : to === 'dead' || !person[to]?.far)
  const speak = (to, text, got) => (person[id].tape ? null : hears(to) ? { say: text, to, got } : { do: { t: 'note', to, text } })
  const fav = person[id].favor, favor = fav && !fav.used && !fav.lost && v.you.alive && cue.favor === undefined ? fav.k : null
  const use = (to) => (to === undefined && favor !== 'butter' ? null : { do: { t: 'favor', to } })
  const g = { v, r, b, R: b.round, now, id, rnd, one, free, cue, person, others, on, nm, long, live, my, ours, likes, best, worst, line, about, speak, favor, use }

  // First, whatever's happened to them since they last looked.
  for (const m of mail) { if (m.i < b.read || m.to !== id) continue; warm(m.from, m.k === 'got' ? 0.35 : 0.05); if (m.k === 'note' && !person[m.from]?.pretend && rnd() < 0.8) b.owe = m.from }
  b.read = mail.length ? mail[mail.length - 1].i + 1 : 0
  if (b.owe && rnd() < 0.5) { const to = b.owe; b.owe = null; return { do: { t: 'note', to, text: one(SAY.back) } } }
  // Somebody handed them the flashlight: they look at the newest round, and then they know who lied to them.
  if (v.you.light) { const x = v.rounds.filter((y) => y.tally).pop(); if (x) return { do: { t: 'shine', n: x.n } } }
  for (const x of v.lit || []) if (!b.lit.includes(x.n)) { b.lit.push(x.n); for (const [w, s] of Object.entries(x.did)) if (w !== id) warm(w, ours(s) ? 0.8 : x.up.some(ours) ? -0.6 : 0) }
  if (v.truth && v.stage !== 'save' && b.seen !== r.n) { b.seen = r.n; const t = v.truth[v.truth.length - 1]; if (t) for (const [x, told] of Object.entries(t.told)) if (told.includes(id) && t.saves[x] !== (t.sat ? t.sat[id] : id)) warm(x, -1.2) }
  // React if the Afterparty just dropped a Receipt exposing this bot.
  const latestLeak = v.leaks && v.leaks.length ? v.leaks[v.leaks.length - 1] : null
  if (latestLeak && latestLeak.who === id && latestLeak.by !== id && b.reactedLeak !== latestLeak.id && free && rnd() < 0.55) {
    b.reactedLeak = latestLeak.id
    return speak('all', line(latestLeak.broke.length ? 'explain' : 'shrug'))
  }
  // Somebody did them a favor, or something that wasn't one.
  for (const f of r.favors) {
    const k = f.k + f.by; if (f.to !== id || b.round.thanked[k]) continue
    b.round.thanked[k] = 1; const nice = ['mitt', 'magnet', 'light', 'pantry'].includes(f.k); warm(f.by, nice ? 1.5 : -1)
    if (nice && free && rnd() < 0.7) return speak(f.by, line('thanks'))
  }
  if (cue.favor) return { do: { t: 'favor', to: cue.favor.to } }
  // Anytime Afterparty Receipt drop: practice cue or organic betrayal bomb.
  if (v.you.canLeak && v.receipts && v.receipts.length) {
    if (cue.leak && v.receipts.some((x) => x.id === cue.leak)) return { do: { t: 'leak', fact: cue.leak } }
    const top = v.receipts[0], juicy = top.broke.length > 0 || (v.stage === 'knife' && r.knife && top.who === r.knife) || (v.stage === 'save' && r.up.includes(top.who))
    if (juicy && now > b.round.at + 4 * SEC && rnd() < 0.14) return { do: { t: 'leak', fact: top.id } }
  }
  // Then whatever it's time for. And if you're in the Afterparty and nobody's saying anything, somebody in there says something.
  return STAGE[v.stage](g) || (!v.you.alive && free && lull && rnd() < 0.1 ? speak('dead', line('dead')) : null)
}

const STAGE = { save: saving, floor: onTheFloor, knife: withTheKnife, raccoon: theDeadDecide, after: afterACut }

// Half the time they talk to a real person, if there's one it could be.
const somebody = (g, ids) => { const real = ids.filter((x) => !g.person[x].pretend); return real.length && g.rnd() < 0.5 ? g.one(real) : g.one(ids) }

function saving(g) {
  const { v, r, b, R, now, id, rnd, one, free, cue, others, long, my, best, worst, line, about, speak, favor, use } = g
  if (r.kind === 'last') return lastTwo(g)
  const canVote = r.kind === 'back' ? true : r.flipped ? !v.you.alive : v.you.alive && (!r.side || my === r.side)
  const S = r.kind === 'sides', up = r.up.filter((x) => !g.ours(x)), isUp = S ? !!my : r.up.includes(id)
  // Pre-Flip Afterparty: no vote yet, just gossip and stir the pot.
  if (!canVote && !v.you.alive) {
    if (R.said || !free || now < R.at + 4 * SEC || rnd() > b.talk * 0.25) return null
    R.said = 1; return speak('dead', line('dead'))
  }
  // Somebody else's side got cut, and it's sorting it out. Nothing to do but have an opinion.
  if (!canVote && r.side && my && my !== r.side) { if (R.said || !free || now < R.at + 3 * SEC || rnd() > b.talk * 0.2) return null; R.said = 1; return speak(one(r.up), line('heckle', about(r.up))) }
  // Post-Flip living players: stripped of voting rights—can only plead, make deals, and spend Favors!
  if (!canVote && v.you.alive) {
    if (favor && now > R.at + 4 * SEC && rnd() < 0.14) {
      const deadVoters = others.filter((p) => !p.alive).map((p) => p.id)
      if (favor === 'magnet' && deadVoters.length) return use(best(deadVoters))
      if (favor === 'glue' && deadVoters.length && rnd() < 0.5) return use(one(deadVoters.filter((x) => !has(r.glued, x))))
      if (favor === 'tape' && rnd() < 0.3) return use(worst(others.map((p) => p.id)))
      if (favor === 'light' && v.rounds.some((x) => x.tally) && rnd() < 0.5) return use(best(others.filter((p) => p.alive).map((p) => p.id)))
    }
    if (isUp && !R.dealsDone && !S && rnd() < 0.25) { R.dealsDone = 1; const to = one(up); if (to && !v.mine.deals?.[to]) return { do: { t: 'deal', to, text: notes.spare } } }
    if (isUp && !R.said && free && now > R.at + 3 * SEC && rnd() < 0.45) { R.said = 1; return speak('all', line('livingFlip', about(up))) }
    return null
  }
  // Eligible voters (living pre-Flip, Afterparty post-Flip, everyone on Wrong Trash Can):
  if (!R.plan) { const who = rnd() < 0.75 ? best(up) : one(up); R.plan = { who, say: up.filter((x) => (x === who ? rnd() < 0.35 + b.talk * 0.6 : rnd() < b.lie * b.talk)), at: now + 2500 + rnd() * (long ? (v.due - now) * 0.8 : 9000), pleas: isUp ? 1 + Math.floor(rnd() * 2 * b.talk) : 0, deals: isUp && !S ? Math.round(rnd() * 2 * b.talk) : 0 } }
  const plan = R.plan
  // Whoever's up puts "I won't cut you" in writing, sometimes to both of the others.
  if (plan.deals > 0 && rnd() < 0.3) { plan.deals--; const to = one(up); if (!v.mine.deals?.[to]) return { do: { t: 'deal', to, text: notes.spare } } }
  // Favors for before the count: a second magnet for somebody they like, glue for an active voter they don't believe, tape for somebody they can't stand.
  if (favor && now > R.at + 4 * SEC && rnd() < 0.12) {
    const all = others.map((p) => p.id)
    const activeVoters = others.filter((p) => !has(r.glued, p.id) && (r.kind === 'back' ? true : r.flipped ? !p.alive : p.alive && (!r.side || p.side === r.side))).map((p) => p.id)
    if (favor === 'magnet') return use(best(all))
    if (favor === 'glue' && activeVoters.length && rnd() < 0.5) return use(one(activeVoters))
    if (favor === 'tape' && rnd() < 0.3) return use(worst(all))
    if (favor === 'light' && v.rounds.some((x) => x.tally) && rnd() < 0.5) return use(best(others.filter((p) => p.alive).map((p) => p.id)))
  }
  // Post-Flip dead players gloat slightly before voting.
  if (r.flipped && !v.you.alive && !R.gloated && free && rnd() < b.talk * 0.25) { R.gloated = 1; return speak('all', line('deadFlip', about(r.up))) }
  // Mostly to your face, where nobody's writing it down. Sometimes in a note, so the other two don't hear.
  if (plan.say.length && rnd() < 0.5) { const x = plan.say.shift(), to = isT(x) ? one(g.on(x)) : x; if (!to) return null; return free && rnd() < 0.6 ? speak(to, line('got'), true) : { do: { t: 'got', to, text: '' } } }
  if (plan.pleas > 0 && free && rnd() < 0.4) { plan.pleas--; return speak(g.live ? 'all' : somebody(g, others.map((p) => p.id)), S ? line('sidePlea', { s: g.nm(my), ...about(up) }) : line('plea', about(up))) }
  const who = cue.save === undefined ? plan.who : cue.save
  if (who && v.mine.save !== who && (v.mine.save ? cue.save : now > plan.at) && !(has(r.glued, id) && v.mine.save)) return { do: { t: 'save', who } }
  return null
}

// Two left. The two of them talk, mostly to whoever they've got something to say sorry for, and the Afterparty votes.
function lastTwo(g) {
  const { v, r, b, R, now, id, rnd, one, free, cue, long, line, speak } = g, past = v.past || {}
  if (v.you.alive) {
    R.pleas ??= 0; if (R.pleas > 2 || !free || rnd() > 0.3) return null
    R.pleas++; const to = somebody(g, Object.keys(past)); if (!to) return null
    return speak(to, line(past[to].cut ? 'lastSorry' : past[to].saved ? 'lastSaved' : 'lastPick', { a: g.nm(r.up.find((y) => y !== id)) }))
  }
  if (!R.plan) { const score = (x) => g.likes(x) + (past[x]?.saved || 0) * 0.5 - (past[x]?.lied || 0) * 0.5 - (past[x]?.cut ? 1 : 0) + rnd() * 1.5, [x, y] = r.up; R.plan = { who: score(x) >= score(y) ? x : y, at: now + 6000 + rnd() * (long ? 9e5 : 13000) } }
  if (!R.said && free && rnd() < b.talk * 0.2) { R.said = 1; const to = one(r.up); return speak(to, line(past[to]?.cut ? 'judgeCut' : past[to]?.saved ? 'judgeNice' : 'judge')) }
  const who = cue.save === undefined ? R.plan.who : cue.save
  return who && v.mine.save !== who && (v.mine.save ? cue.save : now > R.plan.at) && !(has(r.glued, id) && v.mine.save) ? { do: { t: 'save', who } } : null
}

function onTheFloor(g) {
  const { v, r, b, R, now, id, rnd, one, free, cue, on, ours, nm, line, speak } = g, two = r.tie.who, S = isT(two[0]), isIn = two.some(ours)
  if (R.swore !== r.tie.i && free && rnd() < b.talk * 0.6) {
    R.swore = r.tie.i
    if (S) { const mates = isIn ? on(g.my).filter((x) => x !== id) : [], them = one(two.filter((x) => !ours(x))); R.lean = rnd() < b.grab ? 'grab' : 'leave'; return mates.length ? speak(one(mates), line(R.lean === 'grab' ? 'sideGrab' : 'sideLeave')) : speak(one(on(them)), line('grab', { a: nm(them) })) }
    const to = isIn ? one(two.filter((x) => x !== id)) : one(two), other = two.find((x) => x !== to && x !== id)
    return speak(to, isIn ? line('leave') : line('grab', { a: other && nm(other) }))
  }
  if (!isIn || v.mine.tap || cue.tap === 'wait' || now < v.opens + 1500) return null
  const race = v.can && r.tie.third && !v.can.includes(r.tie.third)
  return { do: { t: 'tap', v: cue.tap || (S && R.lean) || (rnd() < (race ? 0.8 : b.grab) ? 'grab' : 'leave') } }
}

function withTheKnife(g) {
  const { v, r, b, R, now, id, rnd, one, free, cue, person, others, on, nm, long, my, ours, likes, best, worst, line, about, speak, favor, use } = g
  const lock = Math.max(v.opens || 0, r.aside ? r.aside.until : 0), S = isT(r.knife), atRisk = v.risk.some(ours), rest = v.risk.filter((x) => !ours(x))
  // Favors for once the Knife's out: a mitt for a friend, butter anytime someone holds the Knife, pantry for someone they like, tape for the other one.
  if (favor && !ours(r.knife) && !R.thought && now > lock - 9 * SEC) {
    R.thought = 1; const friend = best(v.can.filter((x) => !ours(x)))
    if (favor === 'mitt' && friend && likes(friend) > 0.2 && rnd() < 0.7) return use(friend)
    if (favor === 'butter' && (atRisk ? rnd() < 0.75 : likes(r.knife) < -0.3 && rnd() < 0.5)) return use()
    if (favor === 'tape' && atRisk && !S && rest.length === 1 && rnd() < 0.5) return use(rest[0])
    if (favor === 'pantry' && rnd() < 0.5) return use(best(others.filter((p) => p.id !== r.knife && !(S && p.alive && p.side === r.knife)).map((p) => p.id)))
    if (['magnet', 'light'].includes(favor) && atRisk && !S && rnd() < 0.55) return use(r.knife)
  }
  if (atRisk && v.can.some(ours) && !R.asked && free) {
    R.asked = 1; const have = others.filter((p) => p.alive && p.favor && !p.favor.used && !p.favor.lost && !(S && p.side === my)).map((p) => p.favor.k), want = (S ? ['mitt', 'butter'] : ['mitt', 'butter', 'pantry']).find((x) => have.includes(x))
    if (want && rnd() < 0.5) return speak('all', line('want', { h: nm(r.knife), s: nm(my) }, (S ? SAY.wantUs : SAY.want)[want]))
  }
  if (ours(r.knife)) {
    R.when ||= Math.max(now, lock) + 1400 + rnd() * (long ? Math.min(4 * HOUR, (v.due - now) * 0.6) : 5500); if (now < lock) R.when = Math.max(R.when, lock + 1100)
    const who = cue.cut || !S || rnd() < 0.8 ? worst(v.can, cue.cut) : one(v.can), soft = cue.hand || (cue.cut === undefined && rnd() < b.soft * (S ? 0.25 : 0.5))
    if (S) { const mates = on(r.knife).filter((x) => x !== id); if (!R.huddle && mates.length && free && rnd() < b.talk * 0.5) { R.huddle = 1; return speak(one(mates), line('huddle', { a: nm(who) })) } if (v.mine.chop) return null }
    if (now > R.when) return { do: soft ? { t: 'hand' } : { t: 'cut', who } }
    return !S && now > R.when - 3500 ? { over: rnd() < 0.25 ? null : one(v.can) } : null
  }
  if (R.spoke || !free || (atRisk ? rnd() > 0.3 + b.talk * 0.6 : now < lock - 12 * SEC || rnd() > b.talk * 0.4)) return null
  R.spoke = 1; const to = S ? one(on(r.knife)) : r.knife
  return person[to] ? speak(to, line(atRisk ? (S ? 'sideBeg' : 'beg') : v.you.alive ? 'stir' : 'ghost', { h: nm(r.knife), ...about(rest) })) : null
}

function theDeadDecide(g) {
  const { v, R, now, rnd, free, cue, others, ours, worst, line, about, speak } = g
  if (v.you.alive) { if (!v.can.some(ours) || R.bribed || !free) return null; R.bribed = 1; return speak('dead', line('bribe', about(v.can.filter((x) => !ours(x))))) }
  R.order ||= now + 12 * SEC + rnd() * 4000
  if (v.mine.order || (now < R.order && others.some((p) => !p.pretend && !p.alive && p.here && !v.orders[p.id]))) return null
  return { do: { t: 'order', who: worst(v.can, cue.order) } }
}

function afterACut(g) {
  const { v, id, rnd, one, cue, worst } = g
  if (v.canPick && !v.mine.pick && rnd() < 0.5) return { do: { t: 'pick', who: cue.pick || rnd() < 0.7 ? worst(v.canPick, cue.pick) : one(v.canPick) } }
  return v.duel && !v.ready.includes(id) && rnd() < 0.4 ? { do: { t: 'next' } } : null
}
