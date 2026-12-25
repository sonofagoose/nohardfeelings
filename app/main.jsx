/* global __SERVER__ */
import { render } from 'preact'
import { useState, useEffect, useMemo, useRef } from 'preact/hooks'
import '@fontsource/bagel-fat-one/latin-400.css'
import '@fontsource/bagel-fat-one/latin-ext-400.css'
import '@fontsource/caveat-brush/latin-400.css'
import '@fontsource/caveat-brush/latin-ext-400.css'
import '@fontsource/atkinson-hyperlegible-next/latin-400.css'
import '@fontsource/atkinson-hyperlegible-next/latin-700.css'
import '@fontsource/atkinson-hyperlegible-next/latin-ext-400.css'
import '@fontsource/atkinson-hyperlegible-next/latin-ext-700.css'
import './style.css'
import * as W from '../game/words.js'
import { plainCode, prettyCode, linkCode } from '../game/codes.js'
import { Raccoon } from './art.jsx'
import { Btn, Letters, Sheet } from './bits.jsx'
import { Play, Plain, owes } from './play.jsx'
import { Book, How } from './book.jsx'
import { call, connect, games, guests, setGuests, keyFor, remember, forget, finished } from './net.js'
import { practice } from './practice.js'

const SERVER = typeof __SERVER__ === 'undefined' ? true : __SERVER__
const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const site = () => location.host
const path = (code) => { if (SERVER) history.replaceState(null, '', code ? '/' + linkCode(code) : '/') }

// Which game is this phone in? The address says, and an iPhone's Home Screen icon says which seat too.
function where() {
  if (SERVER && location.pathname === '/rules') return { at: 'rules' }
  let c = SERVER ? plainCode(location.pathname) : ''
  if (!c || !prettyCode(c).includes(' ')) return { at: 'home' }
  const me = new URLSearchParams(location.search).get('me')
  if (me) {
    history.replaceState(null, '', location.pathname)
    if (/^[\w-]{32}$/.test(me) && !keyFor(c) && !finished(c)) remember(c, { key: me })
    // the icon always opens the game it was made in, so go to whichever one you were in last
    const last = games()[0]; if (!last) { path(null); return { at: 'home' } }
    if (last.code !== c) path((c = last.code))
  }
  return keyFor(c) ? { at: 'game', code: c, k: keyFor(c) } : { at: 'join', code: c, sent: /[a-z]/.test(location.pathname) } // small letters: somebody sent them the link
}

function App() {
  const [r, go] = useState(where)
  const home = () => { path(null); go({ at: 'home' }) }
  if (r.at === 'game') return <Game key={r.code + r.k} code={r.code} k={r.k} home={home} go={go} />
  if (r.at === 'rules') return <Rules home={home} />
  if (r.at === 'practice') return <Practice {...r} home={home} />
  if (r.at === 'new') return <Name title="What do they call you?" button="Make the room" back={home} send={async (name) => { const x = await call('new', { name, tz: tz() }); if (x.no) return x; remember(x.code, { key: x.key, name }); path(x.code); go({ at: 'game', code: x.code, k: x.key }) }} />
  if (r.at === 'join') return <Join code={r.code} sent={r.sent} home={home} inn={(code, k, name) => { if (k) remember(code, { key: k, name }); path(code); go({ at: 'game', code, k }) }} />
  if (r.at === 'pretend') return <Pretend home={home} start={(name, n, days) => go({ at: 'practice', name, n, days })} />
  return <Home go={go} />
}

function Home({ go }) {
  const [how, setHow] = useState(false), old = SERVER ? games().filter((g) => Date.now() - g.at < 21 * 864e5).slice(0, 2) : []
  useEffect(() => { document.body.dataset.spot = 'fridge' }, [])
  return <main class="spot fridge home"><div class="wall"><h1 class="title"><Letters text={W.home.big[0]} /><Letters text={W.home.big[1]} /><Letters text={W.home.big[2]} /></h1><p class="lead">{W.home.line}</p></div>
    <div class="scene"><div class="peeker"><Raccoon mood="grin" /></div></div>
    <div class="foot">{old.map((g) => <Btn k="go wide" onClick={() => { path(g.code); go({ at: 'game', code: g.code, k: g.key }) }}>{W.home.back(prettyCode(g.code))}</Btn>)}
      {SERVER ? <><Btn k={(old.length ? '' : 'go ') + 'wide'} onClick={() => go({ at: 'new' })}>{W.home.start}</Btn><Btn k="ink wide" onClick={() => go({ at: 'join' })}>{W.home.join}</Btn></> : <p class="tiny">{W.home.pretendOnly}</p>}
      <Btn k={(SERVER ? 'quiet ' : 'go ') + 'wide'} onClick={() => go({ at: 'pretend' })}>{W.home.practice}</Btn><Btn k="wide quiet" onClick={() => setHow(true)}>{W.home.how}</Btn></div>
    {how && <Sheet title={W.home.how} onClose={() => setHow(false)}><How /></Sheet>}</main>
}

function Name({ title, button, send, back, extra, initial }) {
  const last = games()[0]?.name || '', [name, set] = useState(initial ?? last), [no, setNo] = useState(null), [busy, setBusy] = useState(false)
  useEffect(() => { document.body.dataset.spot = 'fridge' }, [])
  return <main class="spot fridge form"><form onSubmit={async (e) => { e.preventDefault(); if (busy) return; if (!name.trim()) return setNo('noname'); setBusy(true); const x = await send(name.trim()); setBusy(false); if (x?.no) setNo(x.no) }}><div class="wall">{extra}<label class="big" for="name">{title}</label><input id="name" class="field name" value={name} maxLength={14} onInput={(e) => { set(e.target.value); setNo(null) }} autocomplete="off" autocorrect="off" spellcheck={false} enterKeyHint="go" placeholder="Your name" />{no && <p class="err" role="alert">{W.nopes[no] || W.nopes.odd}</p>}{no === 'taken' && extra !== undefined && <Btn k="ink wide" onClick={() => send(name.trim(), true).then((x) => x?.no && setNo(x.no))}>{W.phone.mine}</Btn>}
    <Btn k="go wide" type="submit" disabled={busy}>{busy ? 'One second' : button}</Btn><Btn k="wide quiet" onClick={back}>Back</Btn></div></form></main>
}

function Join({ code: given, sent, home, inn }) {
  const [code, set] = useState(given ? prettyCode(given) : ''), [ok, setOk] = useState(null), [no, setNo] = useState(null), [busy, setBusy] = useState(false)
  const look = async (c) => { const p = plainCode(c); if (!p) return setNo('nocode'); setBusy(true); const x = await call('r/' + p, null, keyFor(p)); setBusy(false); if (x.no) return setNo(x.no); if (x.you) return inn(p, keyFor(p), undefined); setOk({ code: p, ...x }) }
  useEffect(() => { document.body.dataset.spot = 'fridge'; if (given) look(given) }, [])
  if (ok) return <Name title="And you are?" button="I’m in" back={home} extra={<Letters text={prettyCode(ok.code)} class="codeletters" />} send={async (name, me) => { const x = await call(`r/${ok.code}/${me ? 'me' : 'in'}`, { name, tz: tz(), sent: !!sent && ok.code === given }); if (x.no) return x; inn(ok.code, x.key, name) }} />
  return <main class="spot fridge form"><form onSubmit={(e) => { e.preventDefault(); if (!busy) look(code) }}><div class="wall"><label class="big" for="code">What’s the code?</label><p class="lead">Two silly words. They’re on the phone of whoever started it.</p>
    <input id="code" class="field" value={code} onInput={(e) => { set(e.target.value); setNo(null) }} autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck={false} enterKeyHint="next" placeholder="LIKE THIS" />{no && <p class="err" role="alert">{W.nopes[no] || W.nopes.odd}</p>}
    <Btn k="go wide" type="submit" disabled={busy || !code.trim()}>{busy ? 'Looking' : 'Next'}</Btn><Btn k="wide quiet" onClick={home}>Back</Btn></div></form></main>
}

// One game on one phone. Usually that's one person. If somebody's battery died it's two, and they hand it back and forth.
function Game({ code, k, home, go }) {
  const sit = (s) => ({ ...s, conn: connect(code, s.key, s.key.slice(0, 8)) })
  const mine = useMemo(() => connect(code, k || keyFor(code)), []), [more, setMore] = useState(() => guests(code).map(sit)), [on, setOn] = useState(mine), [give, setGive] = useState(null), [say, setSay] = useState(null), [, again] = useState(0)
  const all = [{ conn: mine }, ...more], every = useRef(all); every.current = all
  const tell = (t) => { setSay(t); setTimeout(() => setSay(null), 5000) }
  const drop = (conn) => { conn.close(); setMore((l) => { const left = l.filter((s) => s.conn !== conn); setGuests(code, left.map(({ key, name }) => ({ key, name }))); return left }); setGive((g) => (g?.conn === conn ? null : g)); setOn((o) => (o === conn ? mine : o)) }
  useEffect(() => () => every.current.forEach((s) => s.conn.close()), [])
  // keep an eye on both, so it can say whose turn it is, and when somebody's phone comes back
  useEffect(() => { const off = all.map((s) => s.conn.sub((st) => { s.conn.last = st; if (st.no && s.name) { tell(st.no === 'signedout' ? W.friend.back(s.name) : W.friend.nope(s.name)); drop(s.conn) } else if (more.length) again((n) => n + 1) })); return () => off.forEach((f) => f()) }, [more])
  const friend = {
    has: (name) => more.some((s) => s.name === name),
    async ask(name) { const x = await call(`r/${code}/me`, { name, friend: 1 }, on.key); if (x.no) return tell(W.nopes[x.no] || W.nopes.odd); setMore((l) => { const out = [...l, sit({ key: x.key, name })]; setGuests(code, out.map((s) => ({ key: s.key, name: s.name }))); return out }) },
  }
  const leave = () => {
    if (on !== mine) return drop(on)
    const next = more.find((s) => s.conn.last?.view); forget(code)
    if (next) { remember(code, { key: next.key, name: next.name }); setGuests(code, more.filter((s) => s !== next).map(({ key, name }) => ({ key, name }))); return go({ at: 'game', code, k: next.key }) }
    home()
  }
  const nameOf = (s) => s.name || s.conn.last?.view?.you.name || 'You'
  return <>
    {more.length > 0 && <nav class="peekbar" aria-label={W.friend.whose}>{all.map((s) => (s.conn.last?.waiting || (s.name && !s.conn.last?.view) ? <span class="asking">{W.friend.asking(s.name)}</span> : <button type="button" aria-pressed={on === s.conn && !give} onClick={() => on !== s.conn && setGive(s)}>{nameOf(s)}{on !== s.conn && owes(s.conn.last?.view) && <b class="dot" aria-label="has something to do">!</b>}</button>))}</nav>}
    {say && <p class="oops" role="status">{say}</p>}
    {give ? <Plain big={W.friend.give(nameOf(give))} mood="idle"><p class="lead center">{W.friend.giveSmall}</p><Btn k="go wide" onClick={() => { setOn(give.conn); setGive(null) }}>{W.friend.im(nameOf(give))}</Btn><Btn k="wide quiet" onClick={() => setGive(null)}>{W.friend.never}</Btn></Plain>
      : <Play key={on.key} conn={on} site={site()} friend={friend} onLeave={leave} />}
  </>
}

// The rulebook on its own page, for paper.
function Rules({ home }) {
  useEffect(() => { document.body.dataset.spot = 'fridge'; document.documentElement.classList.add('reading'); return () => document.documentElement.classList.remove('reading') }, [])
  return <main class="rulespage"><Book /><div class="noprint"><Btn k="ink wide" onClick={() => print()}>Print it</Btn><Btn k="go wide" onClick={home}>Play it on phones</Btn></div></main>
}

function Pretend({ home, start }) {
  const [n, set] = useState(7), [days, setDays] = useState(false)
  useEffect(() => { document.body.dataset.spot = 'fridge' }, [])
  return <Name title="What do they call you?" button={`Play with ${n - 1} pretend ${n === 2 ? 'person' : 'people'}`} back={home} send={async (name) => start(name, n, days && n > 8)} extra={<><div class="howmany"><span>How many of you?</span><Btn onClick={() => set(Math.max(2, n - 1))} aria-label="Fewer">−</Btn><b>{n}</b><Btn onClick={() => set(Math.min(24, n + 1))} aria-label="More">+</Btn></div>{n > 8 && <div class="opts"><Btn k={'small ' + (days ? '' : 'ink')} aria-pressed={!days} onClick={() => setDays(false)}>All in one go</Btn><Btn k={'small ' + (days ? 'ink' : '')} aria-pressed={days} onClick={() => setDays(true)}>One round a day</Btn></div>}</>} />
}
function Practice({ name, n, days, home }) {
  const conn = useMemo(() => practice(name, n, { days }), []), [who, set] = useState(conn.me), [st, setSt] = useState(null), a = st?.aloud, pace = st?.view.pace
  useEffect(() => { window.nhf = conn; return () => conn.close() }, [conn])
  useEffect(() => conn.sub(setSt), [conn])
  const seats = conn.seats(), call = (id, cap) => (id === who ? (cap ? 'You' : 'you') : id === 'dead' ? 'the dead' : seats.find((s) => s.id === id)?.name)
  // The room's on top and the phone's underneath, because that's where people look when they talk to each other.
  return <><div class="around">
    <nav class="peekbar" aria-label="Look at somebody else’s phone"><span>Whose phone?</span>{seats.map((s) => <button type="button" aria-pressed={who === s.id} onClick={() => { conn.look(s.id); set(s.id) }}>{s.id === conn.me ? 'Yours' : s.name}</button>)}<button type="button" class="skip" onClick={() => (conn.showing ? conn.showing() : conn.skip())}>Skip ahead</button></nav>
    <p class="heard" key={a?.at || 0} aria-live="polite">{a ? <span class={a.text.length > 74 ? 'long' : ''}><b>{W.pretend.says(call(a.by, true), a.to && call(a.to), a.dead)}</b> “{a.text}”</span> : <span class="who">{W.pretend[pace === 'days' ? 'apart' : pace === 'slow' ? 'house' : 'room']}</span>}</p>
  </div><Play key={who} conn={conn} site={site()} onLeave={home} /></>
}

try { if (SERVER) navigator.serviceWorker?.register('/sw.js').catch(() => {}) } catch {}
render(<App />, document.getElementById('app'))
