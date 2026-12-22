/* global __SERVER__ */
import { render } from 'preact'
import { useState, useEffect, useMemo } from 'preact/hooks'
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
import { Play } from './play.jsx'
import { How } from './sheets.jsx'
import { call, connect, games, keyFor, remember, forget } from './net.js'
import { practice } from './practice.js'

const SERVER = typeof __SERVER__ === 'undefined' ? true : __SERVER__
const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const site = () => location.host
const path = (code) => { if (SERVER) history.replaceState(null, '', code ? '/' + linkCode(code) : '/') }

function App() {
  const [r, go] = useState(() => { const c = SERVER ? plainCode(location.pathname) : ''; return c && prettyCode(c).includes(' ') ? (keyFor(c) ? { at: 'game', code: c, k: keyFor(c) } : { at: 'join', code: c }) : { at: 'home' } })
  const home = () => { path(null); go({ at: 'home' }) }
  if (r.at === 'game') return <Game key={r.code} code={r.code} k={r.k} home={home} />
  if (r.at === 'practice') return <Practice {...r} home={home} />
  if (r.at === 'new') return <Name title="What do they call you?" button="Make the room" back={home} send={async (name) => { const x = await call('new', { name, tz: tz() }); if (x.no) return x; remember(x.code, { key: x.key, name }); path(x.code); go({ at: 'game', code: x.code, k: x.key }) }} />
  if (r.at === 'join') return <Join code={r.code} home={home} inn={(code, k, name) => { if (k) remember(code, { key: k, name }); path(code); go({ at: 'game', code, k }) }} />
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

function Join({ code: given, home, inn }) {
  const [code, set] = useState(given ? prettyCode(given) : ''), [ok, setOk] = useState(null), [no, setNo] = useState(null), [busy, setBusy] = useState(false)
  const look = async (c) => { const p = plainCode(c); if (!p) return setNo('nocode'); setBusy(true); const x = await call('r/' + p, null, keyFor(p)); setBusy(false); if (x.no) return setNo(x.no); if (x.you) return inn(p, keyFor(p), undefined); setOk({ code: p, ...x }) }
  useEffect(() => { document.body.dataset.spot = 'fridge'; if (given) look(given) }, [])
  if (ok) return <Name title="And you are?" button="I’m in" back={home} extra={<Letters text={prettyCode(ok.code)} class="codeletters" />} send={async (name, me) => { const x = await call(`r/${ok.code}/${me ? 'me' : 'in'}`, { name, tz: tz() }); if (x.no) return x; inn(ok.code, x.key, name) }} />
  return <main class="spot fridge form"><form onSubmit={(e) => { e.preventDefault(); if (!busy) look(code) }}><div class="wall"><label class="big" for="code">What’s the code?</label><p class="lead">Two silly words. They’re on the phone of whoever started it.</p>
    <input id="code" class="field" value={code} onInput={(e) => { set(e.target.value); setNo(null) }} autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck={false} enterKeyHint="next" placeholder="LIKE THIS" />{no && <p class="err" role="alert">{W.nopes[no] || W.nopes.odd}</p>}
    <Btn k="go wide" type="submit" disabled={busy || !code.trim()}>{busy ? 'Looking' : 'Next'}</Btn><Btn k="wide quiet" onClick={home}>Back</Btn></div></form></main>
}

function Game({ code, k, home }) {
  const conn = useMemo(() => connect(code, k || keyFor(code)), [code])
  useEffect(() => () => conn.close(), [conn])
  return <Play conn={conn} site={site()} onLeave={() => { forget(code); home() }} />
}

function Pretend({ home, start }) {
  const [n, set] = useState(7), [days, setDays] = useState(false)
  useEffect(() => { document.body.dataset.spot = 'fridge' }, [])
  return <Name title="What do they call you?" button={`Play with ${n - 1} pretend ${n === 2 ? 'person' : 'people'}`} back={home} send={async (name) => start(name, n, days && n > 8)} extra={<><div class="howmany"><span>How many of you?</span><Btn onClick={() => set(Math.max(2, n - 1))} aria-label="Fewer">−</Btn><b>{n}</b><Btn onClick={() => set(Math.min(20, n + 1))} aria-label="More">+</Btn></div>{n > 8 && <div class="opts"><Btn k={'small ' + (days ? '' : 'ink')} aria-pressed={!days} onClick={() => setDays(false)}>All in one go</Btn><Btn k={'small ' + (days ? 'ink' : '')} aria-pressed={days} onClick={() => setDays(true)}>One round a day</Btn></div>}</>} />
}
function Practice({ name, n, days, home }) {
  const conn = useMemo(() => practice(name, n, { days }), []), [who, set] = useState(conn.me)
  useEffect(() => { window.nhf = conn; return () => conn.close() }, [conn])
  return <><nav class="peekbar" aria-label="Look at somebody else’s phone"><span>Look at</span>{conn.seats().map((s) => <button type="button" aria-pressed={who === s.id} onClick={() => { conn.look(s.id); set(s.id) }}>{s.id === conn.me ? 'your phone' : s.name}</button>)}<button type="button" class="skip" onClick={() => (conn.showing ? conn.showing() : conn.skip())}>Skip ahead</button></nav><Play key={who} conn={conn} site={site()} onLeave={home} /></>
}

render(<App />, document.getElementById('app'))
