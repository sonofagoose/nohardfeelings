// Practice: the same rules, run on this phone, with pretend people in every other seat.
// Each of them only ever looks at what their own phone would show them. In one room they talk, like people do,
// and their phones only do what phones are for: a note, a save, a favor, the Knife.
// They talk plainly. Nobody's handing them jokes. They're there so you can see how a round goes, not to be your friends.
import * as G from '../game/rules.js'
import { notes } from '../game/words.js'
import { HOUR } from '../game/clock.js'
import { newCode, plainCode } from '../game/codes.js'

// how often they lie, how soft they are about cutting, how grabby, how much they talk
const PEOPLE = [
  ['Dom', 0.75, 0.05, 0.7, 0.95], ['Kelsey', 0.15, 0.7, 0.2, 0.6], ['Priya', 0.5, 0.05, 0.6, 0.8], ['Odell', 0.1, 0.2, 0.35, 0.25], ['Gloria', 0.3, 0.15, 0.4, 0.8], ['Hollis', 0.6, 0.1, 0.65, 0.9], ['Mina', 0.35, 0.25, 0.45, 0.45],
  ['Tasha', 0.1, 0.1, 0.3, 0.7], ['Theo', 0.55, 0.05, 0.6, 0.7], ['Ren', 0.6, 0.05, 0.6, 0.8], ['Wes', 0.4, 0.2, 0.5, 0.35], ['Bea', 0.55, 0.02, 0.75, 0.6], ['Ray', 0.2, 0.25, 0.4, 0.3], ['Simone', 0.65, 0.02, 0.8, 0.9], ['Greg', 0.4, 0.15, 0.4, 0.6], ['Imani', 0.35, 0.1, 0.5, 0.5], ['Fern', 0.4, 0.3, 0.45, 0.55], ['Sam', 0.25, 0.2, 0.4, 0.4], ['Lorna', 0.35, 0.1, 0.55, 0.6],
]
// What they say, out loud. {a} and {b} are whoever else is in trouble, {h} has the Knife, {f} is a favor.
const SAY = {
  got: ['I got you.', 'I’ve got you. Promise.', 'You’re fine. I got you.', 'It’s you. I’m saving you.', 'I got you. Don’t tell the other two.'],
  plea: ['Somebody save me.', 'Save me and I’ll save you next time.', 'I haven’t done anything to anybody. Save me.', 'Come on. One of you. Save me.', 'If I get the Knife, I’m not cutting anybody here. Probably.'],
  beg: ['Not me. Cut {a}.', 'I saved you. Don’t do this.', 'You told me you wouldn’t.', 'Cut {a}. {a} didn’t even save you.', 'Please. I’ll owe you one.', 'If you cut me, I’m showing everybody what you did.'],
  stir: ['Cut {a}.', 'It’s got to be {a}.', 'Don’t listen to {a}.', 'One of those two lied to you.', 'I’d cut {a}. That’s just me.'],
  ghost: ['I know who saved you, {h}.', 'Cut {a}. Trust me. I can see everything.', '{a} lied to you. Or I’m lying. I’m dead.', 'Ask {a} who they really saved.'],
  bribe: ['Not me. Tell him {a}.', 'I was nice to all of you.', 'Say {a} and I’ll grab it at the end. Then you win.'],
  leave: ['I’m leaving it. I swear.', 'We both leave it. Deal?', 'I’m not grabbing it. Are you?'],
  grab: ['{a}’s going to grab it.', 'Grab it before {a} does.', 'Don’t trust {a}.'],
  explain: ['Okay. I can explain.', 'I meant it when I said it.', 'That’s not how it looks.', 'Yes. Fine. I did that.'],
  sorry: ['You saved me? I didn’t know.', 'Oh. Now I feel bad.', 'You could have said.'],
  bow: ['See? I’m nice.', 'Don’t tell everybody.'],
  shrug: ['I only get one save.', 'And? There were three of you.', 'I never said it was you.'],
  want: { mitt: ['Who’s got the oven mitt? Put it on me.', 'Somebody put a mitt on me.'], butter: ['Somebody butter {h}. Now.', 'Who’s got the butter?'], pantry: ['Somebody get me into the pantry with {h}.'], magnet: ['Who’s got a second magnet? Give it to somebody who’s saving me.'] },
  thanks: ['I owe you one.', 'Thank you. I mean it.', 'I’ll remember that.'],
  dead: ['It’s warm in here.', 'I saved them and they cut me.', 'I can see everybody’s magnets.', 'Do not let that one win.', 'We could make them both grab it.'],
  back: ['Maybe.', 'You say that to everybody.', 'Prove it.', 'Put it in writing.', 'k'],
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
  const nm = (id) => G.seatOf(room, id)?.name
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
    const mail = G.mailFor(room, id), likes = (x) => b.like[x] ?? 0
    for (const m of mail.slice(b.read || 0)) { if (m.from !== id && m.to === id) { b.like[m.from] = likes(m.from) + (m.k === 'got' ? 0.35 : 0.05); if (m.from === who && m.k === 'note' && rnd() < 0.8) b.owe = m.from } } b.read = mail.length
    if (b.owe && rnd() < 0.5) { const to = b.owe; b.owe = null; return act(id, { t: 'note', to, text: one(SAY.back) }) }
    // somebody handed them the flashlight: they look at the newest round, and then they know who lied to them
    if (v.you.light) { const x = v.rounds.filter((y) => y.tally).pop(); if (x) return act(id, { t: 'shine', n: x.n }) }
    for (const x of v.lit || []) if (!b.lit?.[x.n]) { (b.lit ||= {})[x.n] = 1; for (const [w, s] of Object.entries(x.did)) if (w !== id) b.like[w] = likes(w) + (s === id ? 0.8 : x.up.includes(id) ? -0.6 : 0) }
    // somebody did them a favor: they like that, and they say so
    for (const f of r?.favors || []) { const key = r.n + f.k + f.by + f.to; if (b.said[key]) continue; b.said[key] = 1; if (f.to === id && ['mitt', 'magnet', 'light', 'pantry'].includes(f.k)) { b.like[f.by] = likes(f.by) + 1.5; if (free() && rnd() < 0.7) return speak(id, f.by, line('thanks')) } if (f.to === id && ['tape', 'glue', 'butter'].includes(f.k)) b.like[f.by] = likes(f.by) - 1 }
    const fav = v.people.find((p) => p.id === id)?.favor, mine = fav && !fav.used && !fav.lost && v.you.alive ? fav.k : null
    if (v.truth && b.seen !== r.n && v.stage !== 'save') { b.seen = r.n; const t = v.truth[v.truth.length - 1]; if (t) for (const [x, said] of Object.entries(t.told)) if (said.includes(id) && t.saves[x] !== id) b.like[x] = likes(x) - 1.2 }
    const long = v.pace === 'days'
    const best = (l) => l.slice().sort((x, y) => likes(y) - likes(x))[0], worst = (l) => l.slice().sort((x, y) => likes(x) - likes(y))[0]
    if (v.stage === 'save') {
      const up = r.up.filter((x) => x !== id)
      if (!b.plan || b.plan.n !== r.n || b.plan.g !== v.game) { const mine = rnd() < 0.75 ? best(up) : one(up); b.plan = { n: r.n, g: v.game, mine, say: up.filter((x) => (x === mine ? rnd() < 0.35 + b.talk * 0.6 : rnd() < b.lie * b.talk)), at: now + 2500 + rnd() * (long ? (v.due - now) * 0.8 : 9000), pleas: r.up.includes(id) ? 1 + Math.floor(rnd() * 2 * b.talk) : 0, deals: r.up.includes(id) && r.kind === 'cut' ? Math.round(rnd() * 2 * b.talk) : 0 } }
      // whoever's up puts "I won't cut you" in writing, sometimes to both of the others
      if (b.plan.deals > 0 && rnd() < 0.3) { b.plan.deals--; const to = one(up); if (!v.mine.deals?.[to]) return act(id, { t: 'deal', to, text: notes.spare }) }
      // favors for before the count: a second magnet for somebody who's on their side, glue for somebody they don't believe, tape for somebody they can't stand
      if (mine && now > r0(r) + 4000 && rnd() < 0.12) {
        const others = v.people.filter((p) => p.id !== id && !p.left).map((p) => p.id)
        if (mine === 'magnet') return favor(id, best(others))
        if (mine === 'glue' && rnd() < 0.5) return favor(id, one(others.filter((x) => !Object.hasOwn(r.glued, x))))
        if (mine === 'tape' && rnd() < 0.3) return favor(id, worst(others))
        if (mine === 'light' && v.rounds.some((x) => x.tally) && rnd() < 0.5) return favor(id, best(others.filter((x) => v.people.find((p) => p.id === x).alive)))
      }
      // some of it to your face, where nobody's writing it down
      // mostly to your face, where nobody's writing it down. Sometimes in a note, so the other two don't hear.
      if (b.plan.say.length && rnd() < 0.5) { const to = b.plan.say.shift(); return room1() && free() && rnd() < 0.6 ? speak(id, to, line('got'), 'got') : act(id, { t: 'got', to, text: '' }) }
      if (b.plan.pleas > 0 && free() && rnd() < 0.4) { b.plan.pleas--; return speak(id, room1() ? 'all' : rnd() < 0.5 && who !== id ? who : one(v.people.filter((p) => p.id !== id)).id, line('plea', about(up)), 'beg') }
      if (!v.mine.save && now > b.plan.at) return act(id, { t: 'save', who: b.plan.mine })
    }
    if (v.stage === 'floor' && b.swore !== v.game + ':' + r.n && free() && rnd() < b.talk * 0.6) {
      b.swore = v.game + ':' + r.n; const two = r.tie.who, in_ = two.includes(id), to = in_ ? one(two.filter((x) => x !== id)) : one(two), other = two.find((x) => x !== to && x !== id)
      return speak(id, to, in_ ? line('leave') : line('grab', { a: other && nm(other) }), 'stir')
    }
    if (v.stage === 'floor' && r.tie.who.includes(id) && !v.mine.tap && now > v.opens + 1500) return act(id, { t: 'tap', v: rnd() < b.grab ? 'grab' : 'leave' })
    if (v.stage === 'knife') {
      b.when ??= {}; const k = v.game + ':' + r.n
      // favors for once the Knife's out: a mitt for a friend, butter if it's about to be you, the pantry for whoever they like, tape for the other one
      if (mine && r.knife !== 'raccoon' && r.knife !== id && b.fav !== k && now > (v.opens || 0) - 9000) {
        b.fav = k; const at = v.risk.includes(id), other = v.risk.filter((x) => x !== id), friend = best(v.can.filter((x) => x !== id))
        if (mine === 'mitt' && friend && likes(friend) > 0.2 && rnd() < 0.7) return favor(id, friend)
        if (mine === 'butter' && r.kind === 'cut' && (at ? rnd() < 0.75 : likes(r.knife) < -0.3 && rnd() < 0.5)) return favor(id)
        if (mine === 'tape' && at && other.length === 1 && rnd() < 0.5) return favor(id, other[0])
        if (mine === 'pantry' && rnd() < 0.5) { const to = best(v.people.filter((p) => p.id !== id && p.id !== r.knife && !p.left).map((p) => p.id)); if (to) return favor(id, to) }
        if (mine === 'magnet' && at && rnd() < 0.6) return favor(id, r.knife) // a bribe, paid on the spot
        if (mine === 'light' && at && rnd() < 0.5) return favor(id, r.knife)
      }
      // whoever might get cut asks the room for the one thing that would help
      if (v.risk.includes(id) && v.can.includes(id) && b.asked !== k && free() && r.knife !== 'raccoon') { const have = v.people.filter((p) => p.id !== id && p.alive && p.favor && !p.favor.used && !p.favor.lost).map((p) => p.favor.k), want = ['mitt', 'butter', 'pantry'].find((x) => have.includes(x) && (x !== 'butter' || r.kind === 'cut')); if (want && rnd() < 0.5) { b.asked = k; return speak(id, 'all', line('want', { h: nm(r.knife) }, SAY.want[want]), 'beg') } b.asked = k }
      if (r.knife === id) { b.when[k] ||= Math.max(now, v.opens || 0) + 1500 + rnd() * (long ? Math.min(5 * HOUR, (v.due - now) * 0.7) : 6000); if (now < (v.opens || 0)) b.when[k] = Math.max(b.when[k], v.opens + 1200); if (now > b.when[k] - 3500 && now < b.when[k]) return waveIt(rnd() < 0.25 ? null : one(v.can)); if (now > b.when[k]) return rnd() < b.soft * 0.5 ? act(id, { t: 'hand' }) : act(id, { t: 'cut', who: worst(v.can) }) }
      // whoever might get cut goes first, because they've only got half a minute
      else if (r.knife !== 'raccoon' && b.spoke !== k && free() && (v.risk.includes(id) ? rnd() < 0.3 + b.talk * 0.6 : now > (v.opens || 0) - 12000 && rnd() < b.talk * 0.4)) { b.spoke = k; const at = v.risk.includes(id); return speak(id, r.knife, line(at ? 'beg' : v.you.alive ? 'stir' : 'ghost', { h: nm(r.knife), ...about(v.risk.filter((x) => x !== id)) }), at ? 'beg' : 'stir') }
    }
    if (v.stage === 'raccoon' && v.you.alive && v.can.includes(id) && b.bribed !== r.n && free()) { b.bribed = r.n; return speak(id, 'dead', line('bribe', about(v.can.filter((x) => x !== id))), 'beg') }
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
