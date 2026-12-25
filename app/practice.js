// Practice: the same rules, run on this phone, with pretend people in every other seat.
// Each of them only ever looks at what their own phone would show them. In one room they talk, like people do,
// and their phones only do what phones are for: a note, a save, a favor, the Knife.
// They talk the way ordinary people talk at a party. They're only here so you can see how a round goes.
import * as G from '../game/rules.js'
import { notes, SIDE, has } from '../game/words.js'
import { HOUR } from '../game/clock.js'
import { newCode, plainCode } from '../game/codes.js'

// how often they lie, how soft they are about cutting, how grabby, how much they talk
const PEOPLE = [
  ['Dom', 0.75, 0.05, 0.7, 0.95], ['Kelsey', 0.15, 0.7, 0.2, 0.6], ['Priya', 0.5, 0.05, 0.6, 0.8], ['Odell', 0.1, 0.2, 0.35, 0.25], ['Gloria', 0.3, 0.15, 0.4, 0.8], ['Hollis', 0.6, 0.1, 0.65, 0.9], ['Mina', 0.35, 0.25, 0.45, 0.45],
  ['Tasha', 0.1, 0.1, 0.3, 0.7], ['Theo', 0.55, 0.05, 0.6, 0.7], ['Ren', 0.6, 0.05, 0.6, 0.8], ['Wes', 0.4, 0.2, 0.5, 0.35], ['Bea', 0.55, 0.02, 0.75, 0.6], ['Ray', 0.2, 0.25, 0.4, 0.3], ['Simone', 0.65, 0.02, 0.8, 0.9], ['Greg', 0.4, 0.15, 0.4, 0.6], ['Imani', 0.35, 0.1, 0.5, 0.5], ['Fern', 0.4, 0.3, 0.45, 0.55], ['Sam', 0.25, 0.2, 0.4, 0.4], ['Lorna', 0.35, 0.1, 0.55, 0.6],
  ['Caleb', 0.6, 0.15, 0.55, 0.85], ['Jonah', 0.8, 0.03, 0.85, 0.95], ['Nadia', 0.45, 0.05, 0.5, 0.5], ['Marisol', 0.5, 0.02, 0.7, 0.55], ['Ty', 0.3, 0.3, 0.45, 0.2],
]
// What they say, out loud. {a} and {b} are whoever else is in trouble, {h} has the Knife, {s} is their own side.
const SAY = {
  got: ['I got you, don’t worry.', 'I’m saving you, I promise.', 'You’re good, I already picked you.', 'I’m going with you this round.', 'I got you, just don’t tell the other two.'],
  plea: ['Can someone please save me?', 'Save me this time and I’ll save you next time.', 'I haven’t even done anything yet, come on.', 'If I get the Knife I’ll cut {a}, okay?', 'Please don’t let {a} get the Knife.'],
  beg: ['Please don’t, cut {a} instead.', 'I saved you though, you can’t cut me.', 'You said you wouldn’t cut me.', '{a} didn’t even save you.', 'I’ll owe you one if you don’t cut me.', 'If you cut me I’m telling everyone what you did.'],
  stir: ['I’d cut {a} if I were you.', 'It should be {a}.', 'Don’t listen to {a}.', 'I’m pretty sure one of them lied to you.', 'I think {a} would’ve cut you.'],
  ghost: ['{h}, I can see who saved you.', 'Cut {a}, trust me.', '{a} lied to you, I can see it from here.', 'Ask {a} who they really saved.'],
  bribe: ['Can you tell him to cut {a}?', 'Please not me, I’ve been nice to all of you.', 'If you say {a}, I’ll remember that at the end.'],
  leave: ['Let’s both leave it, okay?', 'I’m leaving it, I swear.', 'I’m not going to grab it. Are you?'],
  grab: ['{a} is going to grab it.', 'You should grab it before {a} does.', 'I wouldn’t trust {a}.'],
  explain: ['Okay wait, I can explain.', 'I meant it when I said it!', 'It’s not as bad as it looks.', 'Yeah, okay, I did do that.'],
  sorry: ['Wait, you saved me? I didn’t know that.', 'Oh no, now I feel bad.', 'You should have told me!'],
  bow: ['See, I told you.', 'Okay, don’t make a big deal out of it.'],
  shrug: ['I only get one save.', 'Well, I had to pick someone.', 'I never said it was you.'],
  want: { mitt: ['Who has the oven mitt? Can you put it on me?', 'Can someone give me the oven mitt?'], butter: ['Can someone butter {h}’s fingers?', 'Who has the butter? Please use it.'], pantry: ['Can someone send me into the pantry with {h}?'] },
  // with sides up: {s} is their own side, {a} another one
  sidePlea: ['Can someone save {s}?', 'Save {s} and we’ll save you next time.', 'If we get the Knife we’ll cut {a}.', 'Come on, save {s}.', 'Please don’t let {a} get the Knife.'],
  sideBeg: ['Cut {a}, not us.', 'We saved you, come on.', '{a} wasn’t going to save you.', 'If you cut {a} we’ll all save you next time.', 'If you cut us we’re going to remember it.'],
  huddle: ['I think we should cut {a}.', 'I’m voting to cut {a}.', 'It should be {a}, right?', 'Let’s all vote for {a}.'],
  sideLeave: ['I think we should leave it.', 'Nobody grab it, okay?', 'If they leave it too, we’re both safe.'], sideGrab: ['We should grab it, they’re going to.', 'I’m voting to grab it.'],
  heckle: ['I’d cut {a}.', 'I think it’s going to be {a}.', 'Don’t cut {a}!', 'I’m so glad that’s not us.', 'I think one of you is lying.'],
  wantUs: { mitt: ['Who has the oven mitt? Can you put it on us?', 'Can someone put the oven mitt on {s}?'], butter: ['Can someone butter their fingers?', 'Who has the butter? Please use it.'] },
  // two left. {a} is the other one.
  lastSorry: ['I’m sorry I cut you. Please pick me?', 'It was you or me, you would’ve done the same thing.', 'I really didn’t want to cut you.', 'Okay, I cut you, but {a} did worse.'],
  lastSaved: ['I saved you, remember?', 'I saved you, so can you pick me?'],
  lastPick: ['Can you pick me?', '{a} lied to everyone in here.', 'I never cut you, so pick me.', 'I don’t think {a} should win.'],
  judge: ['Why should I pick you?', 'I haven’t decided yet.', 'I’m still thinking about it.'], judgeCut: ['You cut me though.', 'Oh, now you’re sorry?', 'Why’d you cut me?'], judgeNice: ['You did save me that one time.', 'I might pick you.'],
  thanks: ['Thank you! I owe you one.', 'Oh, thanks.', 'I’ll remember that, thank you.'],
  dead: ['I can see who everyone saved.', 'I saved them and they cut me anyway.', 'I don’t want that one to win.', 'They’re all going to be so nice to us at the end.', 'It’s not so bad in here.'],
  back: ['Maybe.', 'You say that to everyone.', 'Are you sure?', 'Can you put that in writing?', 'Okay.'],
}

export function practice(name, n, { seed, days } = {}) {
  let a = (seed ?? Math.random() * 2 ** 32) >>> 0, ahead = 0
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const one = (l) => l[Math.floor(rnd() * l.length)], ctx = () => ({ now: Date.now() + ahead, rnd, online: null })
  const code = plainCode(newCode(rnd)), room = G.create({ code, now: ctx().now, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
  room.brisk = true; room.apart = !!days
  const me = G.arrive(room, { name }, ctx()).seat, bots = {}
  const names = PEOPLE.slice().filter((p) => p[0].toLowerCase() !== name.trim().toLowerCase()).sort(() => rnd() - 0.5).slice(0, n - 1)
  for (const p of names) bots[G.arrive(room, { name: p[0] }, ctx()).seat] = { lie: p[1], soft: p[2], grab: p[3], talk: p[4], like: {}, next: 0, told: 0, said: {} }
  for (const [id, b] of Object.entries(bots)) for (const s of room.seats) if (s.id !== id) b.like[s.id] = rnd() * 2 - 1
  const subs = new Set(), used = new Set()
  let who = me, closed = false, busy = 0, mutter = 0, aloud = null
  // a line for the moment, about the people it's about, and never one you've already read
  const nm = (id) => SIDE[id] || G.seatOf(room, id)?.name, isS = G.isSide, on = (s) => G.sitting(room, s)
  const line = (k, names = {}, from = SAY[k]) => { const fits = from.filter((l) => (l.match(/\{\w\}/g) || []).every((m) => names[m[1]])), fresh = fits.filter((x) => !used.has(x)), t = one(fresh.length ? fresh : fits.length ? fits : ['Hm.']); used.add(t); if (used.size > 30) used.clear(); return t.replace(/\{(\w)\}/g, (_, c) => names[c]) }
  const about = (ids) => { const [a, b] = ids.slice().sort(() => rnd() - 0.5).map(nm); return ids.length > 2 ? { a } : { a, b } }
  let over = null
  const waveIt = (id) => { over = id; say() }
  const state = () => ({ view: G.view(room, who, ctx()), mail: G.mailFor(room, who), status: 'on', waiting: null, no: null, offset: ahead, over: room.stage === 'knife' ? over : (over = null), aloud })
  const say = () => { room.out = []; const s = state(); for (const f of subs) f(s) }
  const act = (id, x) => { try { G.act(room, id, x, ctx()); return {} } catch (e) { if (e instanceof G.Nope) return { no: e.message }; throw e } }
  // Out loud, one at a time, and everybody hears it. Nobody talks while the raccoon's counting, because they're all watching him.
  // All over the house, or over days, they'd send it, so they do.
  const room1 = () => !['days', 'slow'].includes(G.paceOf(room, ctx().now)), free = () => !room1() || (ctx().now > busy && !conn.showing)
  function speak(id, to, text, k = 'note') {
    if (G.seatOf(room, id).tape) return // not a word
    if (!room1()) return act(id, { t: 'note', to, text })
    busy = ctx().now + 1600 + text.length * 42; aloud = { by: id, to: to === 'all' || (to === 'dead' && !G.seatOf(room, id).alive) ? null : to, text, at: Date.now(), dead: !G.seatOf(room, id).alive }
    if (bots[to]) bots[to].like[id] = (bots[to].like[id] ?? 0) + (k === 'got' ? 0.35 : 0.05)
    say()
  }

  // what one pretend person does next, from what's on their phone
  function turn(id, b) {
    const v = G.view(room, id, ctx()), r = v.round, now = v.now
    if (v.stage === 'lobby' || v.stage === 'over') return
    // With sides up, "you" is you or your side. What they think of a side is what they think of the people on it.
    const mail = G.mailFor(room, id), my = v.you.alive ? v.you.side : null, ours = (x) => x === id || (!!my && x === my)
    const likes = (x) => { if (!isS(x)) return b.like[x] ?? 0; const l = on(x).filter((y) => y !== id); return l.length ? l.reduce((n, y) => n + (b.like[y] ?? 0), 0) / l.length : 0 }
    for (const m of mail.slice(b.read || 0)) { if (m.from !== id && m.to === id) { b.like[m.from] = likes(m.from) + (m.k === 'got' ? 0.35 : 0.05); if (m.from === who && m.k === 'note' && rnd() < 0.8) b.owe = m.from } } b.read = mail.length
    if (b.owe && rnd() < 0.5) { const to = b.owe; b.owe = null; return act(id, { t: 'note', to, text: one(SAY.back) }) }
    // somebody handed them the flashlight: they look at the newest round, and then they know who lied to them
    if (v.you.light) { const x = v.rounds.filter((y) => y.tally).pop(); if (x) return act(id, { t: 'shine', n: x.n }) }
    for (const x of v.lit || []) if (!b.lit?.[x.n]) { (b.lit ||= {})[x.n] = 1; for (const [w, s] of Object.entries(x.did)) if (w !== id) b.like[w] = likes(w) + (ours(s) ? 0.8 : x.up.some(ours) ? -0.6 : 0) }
    // somebody did them a favor: they like that, and they say so
    for (const f of r?.favors || []) { const key = r.n + f.k + f.by + f.to; if (b.said[key]) continue; b.said[key] = 1; if (f.to === id && ['mitt', 'magnet', 'light', 'pantry'].includes(f.k)) { b.like[f.by] = likes(f.by) + 1.5; if (free() && rnd() < 0.7) return speak(id, f.by, line('thanks')) } if (f.to === id && ['tape', 'glue', 'butter'].includes(f.k)) b.like[f.by] = likes(f.by) - 1 }
    const fav = v.people.find((p) => p.id === id)?.favor, mine = fav && !fav.used && !fav.lost && v.you.alive ? fav.k : null
    if (v.truth && b.seen !== r.n && v.stage !== 'save') { b.seen = r.n; const t = v.truth[v.truth.length - 1]; if (t) for (const [x, said] of Object.entries(t.told)) if (said.includes(id) && t.saves[x] !== (t.sat ? t.sat[id] : id)) b.like[x] = likes(x) - 1.2 }
    const long = v.pace === 'days'
    const best = (l) => l.slice().sort((x, y) => likes(y) - likes(x))[0], worst = (l) => l.slice().sort((x, y) => likes(x) - likes(y))[0]
    // Two left. The two of them talk, to whoever they cut most of all, and the dead pick. Whoever's dead remembers who did it.
    if (v.stage === 'save' && r.kind === 'last') {
      const key = v.game + ':' + r.n, past = v.past || {}, other = (x) => nm(r.up.find((y) => y !== x))
      if (v.you.alive) {
        if (b.pleas?.k !== key) b.pleas = { k: key, n: 0 }
        if (b.pleas.n < 3 && free() && rnd() < 0.3) { b.pleas.n++; const all = Object.keys(past), to = past[who] && rnd() < 0.5 ? who : one(all); if (!to) return; return speak(id, to, line(past[to].cut ? 'lastSorry' : past[to].saved ? 'lastSaved' : 'lastPick', { a: other(id) }), 'beg') }
        return
      }
      if (b.final?.k !== key) { const score = (x) => likes(x) + (past[x]?.saved || 0) * 0.5 - (past[x]?.lied || 0) * 0.5 - (past[x]?.cut ? 1 : 0) + rnd() * 1.5, [p, q] = r.up; b.final = { k: key, who: score(p) >= score(q) ? p : q, at: now + 6000 + rnd() * (long ? 9e5 : 13000) } }
      if (b.judged !== key && free() && rnd() < b.talk * 0.2) { b.judged = key; const to = one(r.up); return speak(id, to, line(past[to]?.cut ? 'judgeCut' : past[to]?.saved ? 'judgeNice' : 'judge'), 'stir') }
      if (!v.mine.save && now > b.final.at) return act(id, { t: 'save', who: b.final.who })
      return
    }
    // somebody else's side got cut, and it's sorting it out. Nothing to do but make it worse.
    if (v.stage === 'save' && r.side && my && my !== r.side) {
      if (b.heckled !== v.game + ':' + r.n && free() && now > r0(r) + 3000 && rnd() < b.talk * 0.2) { b.heckled = v.game + ':' + r.n; return speak(id, one(r.up), line('heckle', about(r.up)), 'stir') }
    }
    else if (v.stage === 'save') {
      const S = r.kind === 'sides', up = r.up.filter((x) => !ours(x))
      if (!b.plan || b.plan.n !== r.n || b.plan.g !== v.game) { const mine = rnd() < 0.75 ? best(up) : one(up); b.plan = { n: r.n, g: v.game, mine, say: up.filter((x) => (x === mine ? rnd() < 0.35 + b.talk * 0.6 : rnd() < b.lie * b.talk)), at: now + 2500 + rnd() * (long ? (v.due - now) * 0.8 : 9000), pleas: (S ? !!my : r.up.includes(id)) ? 1 + Math.floor(rnd() * 2 * b.talk) : 0, deals: r.up.includes(id) && r.kind === 'cut' ? Math.round(rnd() * 2 * b.talk) : 0 } }
      // whoever's up puts "I won't cut you" in writing, sometimes to both of the others
      if (b.plan.deals > 0 && rnd() < 0.3) { b.plan.deals--; const to = one(up); if (!v.mine.deals?.[to]) return act(id, { t: 'deal', to, text: notes.spare }) }
      // favors for before the count: a second magnet for somebody who's on their side, glue for somebody they don't believe, tape for somebody they can't stand
      if (mine && now > r0(r) + 4000 && rnd() < 0.12) {
        const others = v.people.filter((p) => p.id !== id && !p.left).map((p) => p.id)
        if (mine === 'magnet') return favor(id, best(others))
        if (mine === 'glue' && rnd() < 0.5) return favor(id, one(others.filter((x) => !has(r.glued, x))))
        if (mine === 'tape' && rnd() < 0.3) return favor(id, worst(others))
        if (mine === 'light' && v.rounds.some((x) => x.tally) && rnd() < 0.5) return favor(id, best(others.filter((x) => v.people.find((p) => p.id === x).alive)))
      }
      // mostly to your face, where nobody's writing it down. Sometimes in a note, so the other two don't hear.
      // with sides up, "I got you" goes to one of the people on that side
      if (b.plan.say.length && rnd() < 0.5) { const x = b.plan.say.shift(), to = isS(x) ? one(on(x)) : x; if (!to) return; return room1() && free() && rnd() < 0.6 ? speak(id, to, line('got'), 'got') : act(id, { t: 'got', to, text: '' }) }
      if (b.plan.pleas > 0 && free() && rnd() < 0.4) { b.plan.pleas--; return speak(id, room1() ? 'all' : rnd() < 0.5 && who !== id ? who : one(v.people.filter((p) => p.id !== id)).id, S ? line('sidePlea', { s: nm(my), ...about(up) }) : line('plea', about(up)), 'beg') }
      if (!v.mine.save && now > b.plan.at) return act(id, { t: 'save', who: b.plan.mine })
    }
    if (v.stage === 'floor' && isS(r.tie.who[0]) && b.swore !== v.game + ':' + r.n + ':' + r.tie.i && free() && rnd() < b.talk * 0.6) {
      // two sides and the Knife between them: they talk to their own, or tell the other lot what they think
      b.swore = v.game + ':' + r.n + ':' + r.tie.i; const two = r.tie.who, in_ = two.some(ours), mates = in_ ? on(my).filter((x) => x !== id) : [], them = two.filter((x) => !ours(x))
      b.lean = rnd() < b.grab ? 'grab' : 'leave'
      return in_ && mates.length ? speak(id, one(mates), line(b.lean === 'grab' ? 'sideGrab' : 'sideLeave'), 'stir') : speak(id, one(on(one(them))), line('grab', { a: nm(one(them)) }), 'stir')
    }
    if (v.stage === 'floor' && !isS(r.tie.who[0]) && b.swore !== v.game + ':' + r.n && free() && rnd() < b.talk * 0.6) {
      b.swore = v.game + ':' + r.n; const two = r.tie.who, in_ = two.includes(id), to = in_ ? one(two.filter((x) => x !== id)) : one(two), other = two.find((x) => x !== to && x !== id)
      return speak(id, to, in_ ? line('leave') : line('grab', { a: other && nm(other) }), 'stir')
    }
    if (v.stage === 'floor' && r.tie.who.some(ours) && !v.mine.tap && now > v.opens + 1500) return act(id, { t: 'tap', v: isS(r.tie.who[0]) && b.lean ? b.lean : rnd() < b.grab ? 'grab' : 'leave' })
    if (v.stage === 'knife') {
      b.when ??= {}; const k = v.game + ':' + r.n
      // favors for once the Knife's out: a mitt for a friend, butter if it's about to be you, the pantry for whoever they like, tape for the other one
      const sideK = isS(r.knife)
      if (mine && r.knife !== 'raccoon' && !ours(r.knife) && b.fav !== k && now > (v.opens || 0) - 9000) {
        // with a side holding it, the mitt goes on a side, the butter's for the whole side's fingers, and nobody's bribing four people at once
        b.fav = k; const at = v.risk.some(ours), other = v.risk.filter((x) => !ours(x)), friend = best(v.can.filter((x) => !ours(x)))
        if (mine === 'mitt' && friend && likes(friend) > 0.2 && rnd() < 0.7) return favor(id, friend)
        if (mine === 'butter' && ['cut', 'sides'].includes(r.kind) && (at ? rnd() < 0.75 : likes(r.knife) < -0.3 && rnd() < 0.5)) return favor(id)
        if (mine === 'tape' && at && !sideK && other.length === 1 && rnd() < 0.5) return favor(id, other[0])
        if (mine === 'pantry' && rnd() < 0.5) { const to = best(v.people.filter((p) => p.id !== id && p.id !== r.knife && !p.left && !(sideK && p.alive && p.side === r.knife)).map((p) => p.id)); if (to) return favor(id, to) }
        if (mine === 'magnet' && at && !sideK && rnd() < 0.6) return favor(id, r.knife) // a bribe, paid on the spot
        if (mine === 'light' && at && !sideK && rnd() < 0.5) return favor(id, r.knife)
      }
      // whoever might get cut asks the room for the one thing that would help
      if (v.risk.some(ours) && v.can.some(ours) && b.asked !== k && free() && r.knife !== 'raccoon') { const have = v.people.filter((p) => p.id !== id && p.alive && p.favor && !p.favor.used && !p.favor.lost && !(sideK && p.side === my)).map((p) => p.favor.k), want = (sideK ? ['mitt', 'butter'] : ['mitt', 'butter', 'pantry']).find((x) => have.includes(x) && (x !== 'butter' || r.kind !== 'back')); if (want && rnd() < 0.5) { b.asked = k; return speak(id, 'all', line('want', { h: nm(r.knife), s: nm(my) }, (sideK ? SAY.wantUs : SAY.want)[want]), 'beg') } b.asked = k }
      // their side's got the Knife: they say who, to the others on it, and then they tap. Most taps does it.
      if (sideK && ours(r.knife)) {
        b.when[k] ||= Math.max(now, v.opens || 0) + 1200 + rnd() * (long ? Math.min(3 * HOUR, (v.due - now) * 0.6) : 5000); if (now < (v.opens || 0)) b.when[k] = Math.max(b.when[k], v.opens + 900)
        const mates = on(r.knife).filter((x) => x !== id)
        if (b.huddle !== k && mates.length && free() && rnd() < b.talk * 0.5) { b.huddle = k; return speak(id, one(mates), line('huddle', { a: nm(worst(v.can)) }), 'stir') }
        if (!v.mine.chop && now > b.when[k]) return rnd() < b.soft * 0.25 ? act(id, { t: 'hand' }) : act(id, { t: 'cut', who: rnd() < 0.8 ? worst(v.can) : one(v.can) })
        return
      }
      if (r.knife === id) { b.when[k] ||= Math.max(now, v.opens || 0) + 1500 + rnd() * (long ? Math.min(5 * HOUR, (v.due - now) * 0.7) : 6000); if (now < (v.opens || 0)) b.when[k] = Math.max(b.when[k], v.opens + 1200); if (now > b.when[k] - 3500 && now < b.when[k]) return waveIt(rnd() < 0.25 ? null : one(v.can)); if (now > b.when[k]) return rnd() < b.soft * 0.5 ? act(id, { t: 'hand' }) : act(id, { t: 'cut', who: worst(v.can) }) }
      // whoever might get cut goes first, because they've only got half a minute
      else if (r.knife !== 'raccoon' && b.spoke !== k && free() && (v.risk.some(ours) ? rnd() < 0.3 + b.talk * 0.6 : now > (v.opens || 0) - 12000 && rnd() < b.talk * 0.4)) { b.spoke = k; const at = v.risk.some(ours), to = sideK ? one(on(r.knife)) : r.knife; if (!to) return; return speak(id, to, line(at ? (sideK ? 'sideBeg' : 'beg') : v.you.alive ? 'stir' : 'ghost', { h: nm(r.knife), ...about(v.risk.filter((x) => !ours(x))) }), at ? 'beg' : 'stir') }
    }
    if (v.stage === 'raccoon' && v.you.alive && v.can.some(ours) && b.bribed !== r.n && free()) { b.bribed = r.n; return speak(id, 'dead', line('bribe', about(v.can.filter((x) => !ours(x)))), 'beg') }
    if (v.stage === 'raccoon' && !v.you.alive && !v.mine.order) return act(id, { t: 'order', who: worst(v.can) })
    if (v.stage === 'after') {
      if (v.trueThings) { b.last ??= now + 3500; if (now > b.last) { b.last = null; return act(id, { t: 'words', fact: (v.trueThings[1]?.who === id && rnd() < 0.5 ? v.trueThings[1] : v.trueThings[0])?.id || 'none' }) } return }
      if (v.canPick && !v.mine.pick && rnd() < 0.5) return act(id, { t: 'pick', who: rnd() < 0.7 ? worst(v.canPick) : one(v.canPick) })
      if (r.words?.about === id && !r.words.reply && b.owned !== r.n && rnd() < 0.5) {
        const w = r.words, text = line(w.who === w.by ? 'sorry' : w.broke.length ? 'explain' : w.saved === w.by ? 'bow' : 'shrug', { a: nm(w.by) })
        b.owned = r.n; busy = 0; return room1() ? speak(id, 'all', text) : act(id, { t: 'explain', text })
      }
      if (v.duel && !v.ready.includes(id) && rnd() < 0.4) return act(id, { t: 'next' })
    }
    if (!v.you.alive && free() && now > mutter && rnd() < 0.03) { mutter = now + (long ? 3 * HOUR : 14000); return speak(id, 'dead', line('dead')) }
  }
  const r0 = (r) => G.now3(room)?.at || 0
  const favor = (id, to) => (to === undefined && G.seatOf(room, id).favor?.k !== 'butter' ? null : act(id, { t: 'favor', to }))
  // the game stops while you're not looking at it
  let hid = 0
  const look = () => { if (document.visibilityState === 'hidden') hid = Date.now(); else if (hid) { ahead -= Date.now() - hid; hid = 0; say() } }
  document.addEventListener('visibilitychange', look)
  const timer = setInterval(() => {
    if (closed || document.visibilityState === 'hidden') return
    const c = ctx(), before = room.stage + room.rounds.length + room.mail.length + JSON.stringify(G.now3(room)?.saves || {})
    G.tick(room, c)
    for (const [id, b] of Object.entries(bots)) if (id !== who && c.now > b.next && !room.hold) { b.next = c.now + 700 + rnd() * 2600; turn(id, b) }
    if (before !== room.stage + room.rounds.length + room.mail.length + JSON.stringify(G.now3(room)?.saves || {})) say()
  }, 350)
  act(me, { t: 'go' })
  const conn = {
    code, pretend: true,
    hover(id) { over = id; say() },
    sub(f) { subs.add(f); f(state()); return () => subs.delete(f) },
    async act(x) { const r = act(who, x); if (x.t === 'again' && !r.no) { act(me, { t: 'again' }); if (room.stage === 'over') for (const id of Object.keys(bots)) act(id, { t: 'again' }); if (room.stage === 'lobby') act(room.host, { t: 'go' }) } say(); return r },
    close() { closed = true; clearInterval(timer); document.removeEventListener('visibilitychange', look) },
    me, seats: () => room.seats.map((s) => ({ id: s.id, name: s.name, magnet: s.magnet })), look(id) { who = id; say() }, who: () => who,
    // on to the next thing that happens, with everybody else living through the time in between
    skip() {
      const was = room.stage + room.rounds.length, t = G.nextAlarm(room); if (!t) return
      const step = Math.max(900, (t - ctx().now) / 40)
      for (let i = 0; i < 60 && was === room.stage + room.rounds.length; i++) { for (const [id, b] of Object.entries(bots)) if (id !== who) turn(id, b); ahead += step; G.tick(room, ctx()) }
      say()
    },
  }
  return conn
}
