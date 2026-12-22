// Practice: the same rules, run on this phone, with pretend people in every other seat.
// Each of them only ever looks at what their own phone would show them.
import * as G from '../game/rules.js'
import { PILE } from '../game/words.js'
import { newCode, plainCode } from '../game/codes.js'

// how often they lie, how soft they are about cutting, how grabby, how much they talk
const PEOPLE = [
  ['Dom', 0.75, 0.05, 0.7, 0.95], ['Kelsey', 0.15, 0.7, 0.2, 0.6], ['Priya', 0.5, 0.05, 0.6, 0.8], ['Odell', 0.1, 0.2, 0.35, 0.25], ['Gloria', 0.3, 0.15, 0.4, 0.8], ['Hollis', 0.6, 0.1, 0.65, 0.9], ['Mina', 0.35, 0.25, 0.45, 0.45],
  ['Tasha', 0.1, 0.1, 0.3, 0.7], ['Theo', 0.55, 0.05, 0.6, 0.7], ['Ren', 0.6, 0.05, 0.6, 0.8], ['Wes', 0.4, 0.2, 0.5, 0.35], ['Bea', 0.55, 0.02, 0.75, 0.6], ['Ray', 0.2, 0.25, 0.4, 0.3], ['Simone', 0.65, 0.02, 0.8, 0.9], ['Greg', 0.4, 0.15, 0.4, 0.6], ['Imani', 0.35, 0.1, 0.5, 0.5], ['Fern', 0.4, 0.3, 0.45, 0.55], ['Sam', 0.25, 0.2, 0.4, 0.4], ['Lorna', 0.35, 0.1, 0.55, 0.6],
]
const BACK = ['I’ll think about it. (I won’t.)', 'Who’s asking? Oh. You.', 'You say that to everybody.', 'Prove it.', 'Swear on something expensive.', 'Okay. But ask me WHY I lied.', 'I don’t remember saying that.', 'That’s between me and the raccoon.', 'I’m going to need that in writing. Oh wait.', 'Say it to my face. I’m right here.', 'k', 'You’re doing the voice again.', 'My lawyer says hi.', 'Bold of you to text me.']
const DEADCHAT = ['It’s nice in here. It’s warm. Why is it warm.', 'I saved them and they cut me. I SAVED them.', 'Whoever’s next, bring chips.', 'I can see everybody’s magnets. I feel like a god. A small one.', 'Do NOT let that one win.', 'We could just make them both grab it.', 'He asked me if I was comfortable. The raccoon. He asked.', 'I’m not mad. I’m organized.', 'Did you see who had their magnet on me? Nobody. Look. Nobody.']

export function practice(name, n, { seed } = {}) {
  let a = (seed ?? Math.random() * 2 ** 32) >>> 0, ahead = 0
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const one = (l) => l[Math.floor(rnd() * l.length)], ctx = () => ({ now: Date.now() + ahead, rnd, online: null })
  const code = plainCode(newCode(rnd)), room = G.create({ code, now: ctx().now, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
  room.brisk = true
  const me = G.arrive(room, { name }, ctx()).seat, bots = {}
  const names = PEOPLE.slice().filter((p) => p[0].toLowerCase() !== name.trim().toLowerCase()).sort(() => rnd() - 0.5).slice(0, n - 1)
  for (const p of names) bots[G.arrive(room, { name: p[0] }, ctx()).seat] = { lie: p[1], soft: p[2], grab: p[3], talk: p[4], like: {}, next: 0, told: 0 }
  for (const [id, b] of Object.entries(bots)) for (const s of room.seats) if (s.id !== id) b.like[s.id] = rnd() * 2 - 1
  const subs = new Set(), used = new Set()
  let who = me, closed = false, talking = 0
  const line = (k) => { const fresh = PILE[k].filter((x) => !used.has(x)), t = one(fresh.length ? fresh : PILE[k]); used.add(t); return t }
  const state = () => ({ view: G.view(room, who, ctx()), mail: G.mailFor(room, who), status: 'on', waiting: null, no: null, offset: ahead })
  const say = () => { room.out = []; const s = state(); for (const f of subs) f(s) }
  const act = (id, x) => { try { G.act(room, id, x, ctx()); return {} } catch (e) { if (e instanceof G.Nope) return { no: e.message }; throw e } }

  // what one pretend person does next, from what's on their phone
  function turn(id, b) {
    const v = G.view(room, id, ctx()), r = v.round, now = v.now
    if (v.stage === 'lobby' || v.stage === 'over') return
    const mail = G.mailFor(room, id), likes = (x) => b.like[x] ?? 0
    for (const m of mail.slice(b.read || 0)) { if (m.from !== id && m.to === id) { b.like[m.from] = likes(m.from) + (m.k === 'got' ? 0.35 : m.k === 'nice' ? 0.25 : 0.05); if (bots[id] && m.from === who && m.k === 'note' && rnd() < 0.8) { b.owe = m.from } } } b.read = mail.length
    if (b.owe && rnd() < 0.5) { const to = b.owe; b.owe = null; return act(id, { t: 'note', to, text: one(BACK), k: 'note' }) }
    if (v.truth && b.seen !== r.n && v.stage !== 'save') { b.seen = r.n; const t = v.truth[v.truth.length - 1]; if (t) for (const [x, said] of Object.entries(t.told)) if (said.includes(id) && t.saves[x] !== id) b.like[x] = likes(x) - 1.2 }
    const best = (l) => l.slice().sort((x, y) => likes(y) - likes(x))[0], worst = (l) => l.slice().sort((x, y) => likes(x) - likes(y))[0]
    if (v.stage === 'save') {
      const up = r.up.filter((x) => x !== id)
      if (!b.plan || b.plan.n !== r.n || b.plan.g !== v.game) { const mine = rnd() < 0.75 ? best(up) : one(up); b.plan = { n: r.n, g: v.game, mine, say: up.filter((x) => (x === mine ? rnd() < 0.35 + b.talk * 0.6 : rnd() < b.lie * b.talk)), at: now + 2500 + rnd() * 9000, pleas: r.up.includes(id) ? 1 + Math.floor(rnd() * 2 * b.talk) : 0 } }
      if (b.plan.say.length && rnd() < 0.5) return act(id, { t: 'got', to: b.plan.say.shift(), text: line('got'), made: 1 })
      if (b.plan.pleas > 0 && rnd() < 0.4) { b.plan.pleas--; return act(id, { t: 'note', to: rnd() < 0.5 && who !== id ? who : one(v.people.filter((p) => p.id !== id)).id, text: line('plea'), k: 'beg', made: 1 }) }
      if (!v.mine.save && now > b.plan.at) return act(id, { t: 'save', who: b.plan.mine })
    }
    if (v.stage === 'floor' && r.tie.who.includes(id) && !v.mine.tap && now > v.opens + 1500) return act(id, { t: 'tap', v: rnd() < b.grab ? 'grab' : 'leave' })
    if (v.stage === 'knife') {
      b.when ??= {}; const k = v.game + ':' + r.n
      if (r.knife === id) { b.when[k] ||= now + 6000 + rnd() * 7000; if (now > b.when[k]) return rnd() < b.soft * 0.5 ? act(id, { t: 'hand' }) : act(id, { t: 'cut', who: worst(v.risk) }) }
      else if (r.knife !== 'raccoon' && b.spoke !== k && rnd() < b.talk * 0.5) { b.spoke = k; const at = v.risk.includes(id); return act(id, { t: 'note', to: r.knife, text: line(at ? (rnd() < 0.6 ? 'beg' : 'nice') : rnd() < 0.7 ? 'stir' : 'nice'), k: at ? 'beg' : 'stir', made: 1 }) }
    }
    if (v.stage === 'raccoon' && !v.you.alive && !v.mine.order) return act(id, { t: 'order', who: worst(v.risk.filter((x) => x !== id).length ? v.risk.filter((x) => x !== id) : v.risk) })
    if (v.stage === 'after') {
      if (v.trueThings) { b.last ??= now + 3500; if (now > b.last) { b.last = null; return act(id, { t: 'words', fact: v.trueThings[0]?.id || 'none' }) } return }
      if (v.canPick && !v.mine.pick && rnd() < 0.5) return act(id, { t: 'pick', who: rnd() < 0.7 ? worst(v.canPick) : one(v.canPick) })
      if (v.duel && !v.ready.includes(id) && rnd() < 0.4) return act(id, { t: 'next' })
    }
    if (!v.you.alive && now > talking && rnd() < 0.04) { talking = now + 9000; return act(id, { t: 'note', to: 'dead', text: one(DEADCHAT), k: 'note' }) }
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
    sub(f) { subs.add(f); f(state()); return () => subs.delete(f) },
    async act(x) { const r = act(who, x); if (x.t === 'again' && !r.no) { act(me, { t: 'again' }); if (room.stage === 'over') for (const id of Object.keys(bots)) act(id, { t: 'again' }); if (room.stage === 'lobby') act(room.host, { t: 'go' }) } say(); return r },
    close() { closed = true; clearInterval(timer); document.removeEventListener('visibilitychange', look) },
    me, seats: () => room.seats.map((s) => ({ id: s.id, name: s.name, magnet: s.magnet })), look(id) { who = id; say() }, who: () => who,
    skip() { const t = G.nextAlarm(room); if (t) { ahead += Math.max(0, t - ctx().now) + 5; G.tick(room, ctx()); say() } },
  }
}
