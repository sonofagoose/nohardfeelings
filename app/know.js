// What your own phone knows about somebody: what they told you, leaked Receipts, what everybody saw, and, once you're in the Afterparty, all of it.
import * as W from '../game/words.js'

export function know(v, mail, id, N) {
  const me = v.you.id, out = [], real = new Map((v.truth || []).map((t) => [t.n, t]))
  const leaksByRound = new Map()
  for (const l of v.leaks || []) if (l.who === id) { const arr = leaksByRound.get(l.n) || []; arr.push(l); leaksByRound.set(l.n, arr) }
  for (const r of v.rounds) {
    const add = (text, leaked = false) => out.push({ n: r.n, text, leaked }), t = real.get(r.n), said = mail.filter((m) => m.n === r.n && m.from === id && m.to === me)
    // with sides up, "I got your back, twin" was about their side, so that's what it's held against
    if (t && (t.saves?.[id] || t.told?.[id]?.length)) add(W.fact({ who: id, saved: t.saves[id] || null, broke: (t.told[id] || []).filter((x) => (t.sat ? t.sat[x] : x) !== t.saves[id]) }, N))
    else if (said.some((m) => m.k === 'got')) add(W.know.got(v.heard?.[r.n]))
    if (said.some((m) => m.k === 'deal')) add(W.know.spare)
    if (!t && leaksByRound.has(r.n)) for (const l of leaksByRound.get(r.n)) add(W.fact(l, N) + ' ' + W.know.proof(N(l.by), l.by === me), true)
    if (r.tie?.how && r.tie.who.includes(id)) add((r.tie.grab || []).includes(id) ? W.know.grab : W.know.leave)
    if (t?.taps?.[id]) add(t.taps[id] === 'grab' ? W.know.grab : W.know.leave)
    if (t?.chops?.[id]) add(W.know.chop(W.SIDE[t.chops[id]]))
    if (r.by === id) add(W.know.knife(N(r.cut)))
    if (r.handed === id) add(W.know.handed)
    if (r.unused === id) add(W.know.unused)
    if (r.kind === 'back' && r.tally && v.people.find((p) => p.id === id)?.back === r.n) add(W.know.back)
  }
  return out.reverse()
}
