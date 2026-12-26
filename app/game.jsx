// One game on one phone, and whose turn it is with the phone. Usually it's one person's. If somebody hasn't got a phone,
// or their battery died, it's two people's and they hand it back and forth. And in practice you can pick up anybody pretend's.
import { useState, useEffect, useMemo, useRef } from 'preact/hooks'
import * as W from '../game/words.js'
import { Btn } from './bits.jsx'
import { Play, Plain, owes } from './play.jsx'
import { Around } from './practice.jsx'
import { call, connect, guests, setGuests, keyFor, remember, forget } from './net.js'

export function Game({ code, k, home, go }) {
  const sit = (s) => ({ ...s, conn: connect(code, s.key, s.key.slice(0, 8)) }), plain = ({ key, name }) => ({ key, name })
  const mine = useMemo(() => connect(code, k || keyFor(code)), []), [more, setMore] = useState(() => guests(code).map(sit)), [on, setOn] = useState(mine), [give, setGive] = useState(null), [held, setHeld] = useState(null), [say, setSay] = useState(null), [, again] = useState(0)
  const all = [{ conn: mine }, ...more], every = useRef([]); every.current = [...all.map((s) => s.conn), held]
  const tell = (t) => { setSay(t); setTimeout(() => setSay(null), 5000) }
  const drop = (conn) => { conn.close(); setMore((l) => { const left = l.filter((s) => s.conn !== conn); setGuests(code, left.map(plain)); return left }); setGive((g) => (g?.conn === conn ? null : g)); setOn((o) => (o === conn ? mine : o)) }
  useEffect(() => () => every.current.forEach((c) => c?.close()), [])
  // keep an eye on both, so it can say whose turn it is, and when somebody's phone comes back
  useEffect(() => { const off = all.map((s) => s.conn.sub((st) => { s.conn.last = st; if (st.no && s.name) { tell(st.no === 'signedout' ? W.friend.back(s.name) : W.friend.nope(s.name)); drop(s.conn) } else if (more.length) again((n) => n + 1) })); return () => off.forEach((f) => f()) }, [more])
  const friend = {
    has: (name) => more.some((s) => s.name === name),
    // fresh: they were never on a phone of their own, so there's nobody to ask
    async share(name, fresh) { const x = await call(`r/${code}/${fresh ? 'in' : 'me'}`, { name, friend: 1 }, on.key); if (x.no) { tell(W.nopes[x.no] || W.nopes.odd); return x } setMore((l) => { const out = [...l, sit({ key: x.key, name })]; setGuests(code, out.map(plain)); return out }) },
  }
  // Practice: somebody pretend's phone, or nobody's, and then it's your own again. It stays on the last one until the new one's got something to show.
  const pick = async (seat) => {
    held?.close(); if (!seat) return setHeld(null)
    const x = await mine.pickUp(seat); if (x.no) { setHeld(null); return tell(W.nopes[x.no] || W.nopes.odd) }
    const c = connect(code, x.key, seat, true); let up = false
    c.sub((st) => { if (st.no) setHeld((h) => (h === c ? null : h)); else if (st.view && !up) { up = true; setHeld(c) } })
  }
  // bye: they tapped Leave. Otherwise the game's gone, or it's let go of them.
  const leave = async (bye) => {
    const who = held ? mine : on // nobody pretend's leaving. You are.
    if (bye) await who.act({ t: 'bye' })
    if (who !== mine) return drop(who)
    const next = more.find((s) => s.conn.last?.view); forget(code)
    if (next) { remember(code, plain(next)); setGuests(code, more.filter((s) => s !== next).map(plain)); return go({ at: 'game', code, k: next.key }) }
    home()
  }
  const nameOf = (s) => s.name || s.conn.last?.view?.you.name || 'You', front = held || on
  return <>
    {more.length > 0 && <nav class="peekbar" aria-label={W.friend.whose}>{all.map((s) => (s.conn.last?.waiting ? <span class="asking">{s.conn.last.waiting === 'door' ? W.late.waiting : W.friend.asking(s.name)}</span> : <button type="button" aria-pressed={on === s.conn && !give} onClick={() => on !== s.conn && setGive(s)}>{nameOf(s)}{on !== s.conn && owes(s.conn.last?.view) && <b class="dot" aria-label="has something to do">!</b>}</button>))}</nav>}
    {say && <p class="oops" role="status">{say}</p>}
    <Around mine={mine} front={front} pick={pick} />
    {give ? <Plain big={W.friend.give(nameOf(give))} mood="idle"><p class="lead center">{W.friend.giveSmall}</p><Btn k="go wide" onClick={() => { setOn(give.conn); setGive(null) }}>{W.friend.im(nameOf(give))}</Btn><Btn k="wide quiet" onClick={() => setGive(null)}>{W.friend.never}</Btn></Plain>
      : <Play key={front.key} conn={front} site={location.host} friend={friend} onLeave={leave} />}
  </>
}
