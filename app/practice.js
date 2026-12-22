// Practice: the same rules, run on this phone, with pretend people in every other seat.
// Each of them only ever looks at what their own phone would show them.
import * as G from '../game/rules.js'
import { linesFor, deal } from '../game/words.js'
import { HOUR } from '../game/clock.js'
import { newCode, plainCode } from '../game/codes.js'

// how often they lie, how soft they are about cutting, how grabby, how much they talk
const PEOPLE = [
  ['Dom', 0.75, 0.05, 0.7, 0.95], ['Kelsey', 0.15, 0.7, 0.2, 0.6], ['Priya', 0.5, 0.05, 0.6, 0.8], ['Odell', 0.1, 0.2, 0.35, 0.25], ['Gloria', 0.3, 0.15, 0.4, 0.8], ['Hollis', 0.6, 0.1, 0.65, 0.9], ['Mina', 0.35, 0.25, 0.45, 0.45],
  ['Tasha', 0.1, 0.1, 0.3, 0.7], ['Theo', 0.55, 0.05, 0.6, 0.7], ['Ren', 0.6, 0.05, 0.6, 0.8], ['Wes', 0.4, 0.2, 0.5, 0.35], ['Bea', 0.55, 0.02, 0.75, 0.6], ['Ray', 0.2, 0.25, 0.4, 0.3], ['Simone', 0.65, 0.02, 0.8, 0.9], ['Greg', 0.4, 0.15, 0.4, 0.6], ['Imani', 0.35, 0.1, 0.5, 0.5], ['Fern', 0.4, 0.3, 0.45, 0.55], ['Sam', 0.25, 0.2, 0.4, 0.4], ['Lorna', 0.35, 0.1, 0.55, 0.6],
]
const BACK = ['I’ll think about it. (I won’t.)', 'Who’s asking? Oh. You.', 'You say that to everybody.', 'Prove it.', 'Swear on something expensive.', 'Okay. But ask me WHY I lied.', 'I don’t remember saying that.', 'That’s between me and the raccoon.', 'I’m going to need that in writing. Oh wait.', 'Say it to my face. I’m right here.', 'k', 'You’re doing the voice again.', 'My lawyer says hi.', 'Bold of you to text me.']
const DEADCHAT = ['It’s nice in here. It’s warm. Why is it warm.', 'I saved them and they cut me. I SAVED them.', 'Whoever’s next, bring chips.', 'I can see everybody’s magnets. I feel like a god. A small one.', 'Do NOT let that one win.', 'We could just make them both grab it.', 'He asked me if I was comfortable. The raccoon. He asked.', 'I’m not mad. I’m organized.', 'Did you see who had their magnet on me? Nobody. Look. Nobody.']

export function practice(name, n, { seed, days } = {}) {
  let a = (seed ?? Math.random() * 2 ** 32) >>> 0, ahead = 0
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const one = (l) => l[Math.floor(rnd() * l.length)], ctx = () => ({ now: Date.now() + ahead, rnd, online: null })
  const code = plainCode(newCode(rnd)), room = G.create({ code, now: ctx().now, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
  room.brisk = true; room.apart = !!days
  const me = G.arrive(room, { name }, ctx()).seat, bots = {}
  const names = PEOPLE.slice().filter((p) => p[0].toLowerCase() !== name.trim().toLowerCase()).sort(() => rnd() - 0.5).slice(0, n - 1)
  for (const p of names) bots[G.arrive(room, { name: p[0] }, ctx()).seat] = { lie: p[1], soft: p[2], grab: p[3], talk: p[4], like: {}, next: 0, told: 0 }
  for (const [id, b] of Object.entries(bots)) for (const s of room.seats) if (s.id !== id) b.like[s.id] = rnd() * 2 - 1
  const subs = new Set(), used = new Set()
  let who = me, closed = false, talking = 0
  // a line for the moment, about the people it's about, and never one you've already read
  const nm = (id) => G.seatOf(room, id)?.name
  const line = (k, names = {}) => { const all = linesFor(k, names), fresh = all.filter((x) => !used.has(x)), t = one(fresh.length ? fresh : all); used.add(t); return t }
  const about = (ids) => { const [a, b] = ids.slice().sort(() => rnd() - 0.5).map(nm); return ids.length > 2 ? { a } : { a, b } }
  let over = null
  const waveIt = (id) => { over = id; say() }
  const state = () => ({ view: G.view(room, who, ctx()), mail: G.mailFor(room, who), status: 'on', waiting: null, no: null, offset: ahead, over: room.stage === 'knife' ? over : (over = null) })
  const say = () => { room.out = []; const s = state(); for (const f of subs) f(s) }
  const act = (id, x) => { try { G.act(room, id, x, ctx()); return {} } catch (e) { if (e instanceof G.Nope) return { no: e.message }; throw e } }

  // what one pretend person does next, from what's on their phone
  function turn(id, b) {
    const v = G.view(room, id, ctx()), r = v.round, now = v.now
    if (v.stage === 'lobby' || v.stage === 'over') return
    const mail = G.mailFor(room, id), likes = (x) => b.like[x] ?? 0
    for (const m of mail.slice(b.read || 0)) { if (m.from !== id && m.to === id) { b.like[m.from] = likes(m.from) + (m.k === 'got' ? 0.35 : m.k === 'nice' ? 0.25 : 0.05); if (m.from === who && m.k === 'note' && rnd() < 0.8) b.owe = m.from; if (m.from === who && m.k === 'ask') b.asked = m.from } } b.read = mail.length
    if (b.owe && rnd() < 0.5) { const to = b.owe; b.owe = null; return act(id, { t: 'note', to, text: one(BACK), k: 'note' }) }
    if (v.truth && b.seen !== r.n && v.stage !== 'save') { b.seen = r.n; const t = v.truth[v.truth.length - 1]; if (t) for (const [x, said] of Object.entries(t.told)) if (said.includes(id) && t.saves[x] !== id) b.like[x] = likes(x) - 1.2 }
    const long = v.pace === 'days'
    const best = (l) => l.slice().sort((x, y) => likes(y) - likes(x))[0], worst = (l) => l.slice().sort((x, y) => likes(x) - likes(y))[0]
    if (v.stage === 'save') {
      const up = r.up.filter((x) => x !== id)
      if (!b.plan || b.plan.n !== r.n || b.plan.g !== v.game) { const mine = rnd() < 0.75 ? best(up) : one(up); b.plan = { n: r.n, g: v.game, mine, say: up.filter((x) => (x === mine ? rnd() < 0.35 + b.talk * 0.6 : rnd() < b.lie * b.talk)), at: now + 2500 + rnd() * (long ? (v.due - now) * 0.8 : 9000), pleas: r.up.includes(id) ? 1 + Math.floor(rnd() * 2 * b.talk) : 0, deals: r.up.includes(id) && r.kind === 'cut' ? Math.round(rnd() * 2 * b.talk) : 0 } }
      // whoever's up says who they'd cut, and it isn't always the same person
      const offer = (to) => { const cut = rnd() < 0.5 && up.includes(to) ? null : one(up.filter((x) => x !== to)); return cut || up.includes(to) ? act(id, { t: 'deal', to, cut, text: cut ? deal.cut(nm(cut)) : deal.spare, made: 1 }) : null }
      if (b.asked && r.up.includes(id) && r.kind === 'cut') { const to = b.asked; b.asked = null; return offer(to) }
      if (b.plan.deals > 0 && rnd() < 0.3) { b.plan.deals--; return offer(rnd() < 0.5 && who !== id ? who : one(v.people.filter((p) => p.id !== id)).id) }
      if (b.plan.say.length && rnd() < 0.5) return act(id, { t: 'got', to: b.plan.say.shift(), text: line('got'), made: 1 })
      if (b.plan.pleas > 0 && rnd() < 0.4) { b.plan.pleas--; return act(id, { t: 'note', to: rnd() < 0.5 && who !== id ? who : one(v.people.filter((p) => p.id !== id)).id, text: line('plea', about(up)), k: 'beg', made: 1 }) }
      if (!v.mine.save && now > b.plan.at) return act(id, { t: 'save', who: b.plan.mine })
    }
    if (v.stage === 'floor' && b.swore !== v.game + ':' + r.n && rnd() < b.talk * 0.6) {
      b.swore = v.game + ':' + r.n; const two = r.tie.who, in_ = two.includes(id), to = in_ ? one(two.filter((x) => x !== id)) : one(two), other = two.find((x) => x !== to && x !== id)
      return act(id, { t: 'note', to, text: in_ ? line(r.kind === 'last' ? 'leaveLast' : r.kind === 'duel' ? 'leaveDuel' : 'leave', { a: nm(to) }) : line(v.you.alive ? 'grab' : 'grabDead', { a: other && nm(other) }), k: 'stir', made: 1 })
    }
    if (v.stage === 'floor' && r.tie.who.includes(id) && !v.mine.tap && now > v.opens + 1500) return act(id, { t: 'tap', v: rnd() < b.grab ? 'grab' : 'leave' })
    if (v.stage === 'knife') {
      b.when ??= {}; const k = v.game + ':' + r.n
      if (r.knife === id) { b.when[k] ||= Math.max(now, v.opens || 0) + 1500 + rnd() * (long ? Math.min(5 * HOUR, (v.due - now) * 0.7) : 6000); if (now > b.when[k] - 3500 && now < b.when[k]) return waveIt(rnd() < 0.25 ? null : one(v.risk)); if (now > b.when[k]) return rnd() < b.soft * 0.5 ? act(id, { t: 'hand' }) : act(id, { t: 'cut', who: worst(v.risk) }) }
      else if (r.knife !== 'raccoon' && b.spoke !== k && rnd() < b.talk * 0.5) { b.spoke = k; const at = v.risk.includes(id); return act(id, { t: 'note', to: r.knife, text: line(...(at && rnd() < 0.4 ? ['nice'] : [at ? 'beg' : v.you.alive ? 'stir' : 'ghost', { h: nm(r.knife), ...about(v.risk.filter((x) => x !== id)) }])), k: at ? 'beg' : 'stir', made: 1 }) }
    }
    if (v.stage === 'raccoon' && v.you.alive && v.risk.includes(id) && b.bribed !== r.n) { b.bribed = r.n; return act(id, { t: 'note', to: 'dead', text: line('bribe', about(v.risk.filter((x) => x !== id))), k: 'beg', made: 1 }) }
    if (v.stage === 'raccoon' && !v.you.alive && !v.mine.order) return act(id, { t: 'order', who: worst(v.risk.filter((x) => x !== id).length ? v.risk.filter((x) => x !== id) : v.risk) })
    if (v.stage === 'after') {
      if (v.trueThings) { b.last ??= now + 3500; if (now > b.last) { b.last = null; return act(id, { t: 'words', fact: (v.trueThings[1]?.who === id && rnd() < 0.5 ? v.trueThings[1] : v.trueThings[0])?.id || 'none' }) } return }
      if (v.canPick && !v.mine.pick && rnd() < 0.5) return act(id, { t: 'pick', who: rnd() < 0.7 ? worst(v.canPick) : one(v.canPick) })
      if (r.words?.about === id && !r.words.reply && rnd() < 0.5) return act(id, { t: 'explain', text: line(r.words.who === r.words.by ? 'sorry' : r.words.broke.length ? 'explain' : 'bow', { a: nm(r.words.by) }) })
      if (v.duel && !v.ready.includes(id) && rnd() < 0.4) return act(id, { t: 'next' })
    }
    const chat = DEADCHAT.filter((x) => !used.has(x))
    if (!v.you.alive && chat.length && now > talking && rnd() < 0.04) { talking = now + (long ? 3 * HOUR : 9000); const text = one(chat); used.add(text); return act(id, { t: 'note', to: 'dead', text, k: 'note' }) }
  }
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
  return {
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
}
