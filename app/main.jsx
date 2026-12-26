// Which page you're on: the front page, joining somebody's game, a game, or the rulebook for paper.
import { render } from 'preact'
import { useState, useEffect } from 'preact/hooks'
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
import { Game } from './game.jsx'
import { Book, How } from './book.jsx'
import { call, games, keyFor, remember, finished } from './net.js'

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone
const path = (code) => history.replaceState(null, '', code ? '/' + linkCode(code) : '/')

// Which game is this phone in? The address says, and an iPhone's Home Screen icon says which seat too.
function where() {
  if (location.pathname === '/rules') return { at: 'rules' }
  let c = plainCode(location.pathname)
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
  if (r.at === 'new') return <Name button="Next" back={home} send={async (name) => { const x = await call('new', { name, tz: tz() }); if (x.no) return x; remember(x.code, { key: x.key, name }); path(x.code); go({ at: 'game', code: x.code, k: x.key }) }} />
  if (r.at === 'join') return <Join code={r.code} sent={r.sent} home={home} inn={(code, k, name) => { if (k) remember(code, { key: k, name }); path(code); go({ at: 'game', code, k }) }} />
  return <Home go={go} />
}

function Home({ go }) {
  const [how, setHow] = useState(false), old = games().filter((g) => Date.now() - g.at < 21 * 864e5).slice(0, 2)
  useEffect(() => { document.body.dataset.spot = 'fridge' }, [])
  return <main class="spot fridge home"><div class="wall"><h1 class="title"><Letters text={W.home.big[0]} /><Letters text={W.home.big[1]} /><Letters text={W.home.big[2]} /></h1><p class="lead">{W.home.line}</p></div>
    <div class="scene"><div class="peeker"><Raccoon mood="grin" /></div></div>
    <div class="foot">{old.map((g) => <Btn k="go wide" onClick={() => { path(g.code); go({ at: 'game', code: g.code, k: g.key }) }}>{W.home.back(prettyCode(g.code))}</Btn>)}
      <Btn k={(old.length ? '' : 'go ') + 'wide'} onClick={() => go({ at: 'new' })}>{W.home.start}<small>{W.home.startSub}</small></Btn><Btn k="ink wide" onClick={() => go({ at: 'join' })}>{W.home.join}</Btn><Btn k="wide quiet" onClick={() => setHow(true)}>{W.home.how}</Btn></div>
    {how && <Sheet title={W.home.how} onClose={() => setHow(false)}><How /></Sheet>}</main>
}

function Name({ button, send, back, extra }) {
  const [name, set] = useState(games()[0]?.name || ''), [no, setNo] = useState(null), [busy, setBusy] = useState(false)
  useEffect(() => { document.body.dataset.spot = 'fridge' }, [])
  return <main class="spot fridge form"><form onSubmit={async (e) => { e.preventDefault(); if (busy) return; if (!name.trim()) return setNo('noname'); setBusy(true); const x = await send(name.trim()); setBusy(false); if (x?.no) setNo(x.no) }}><div class="wall">{extra}<label class="big" for="name">What’s your name?</label><input id="name" class="field name" value={name} maxLength={14} onInput={(e) => { set(e.target.value); setNo(null) }} autocomplete="off" autocorrect="off" spellcheck={false} enterKeyHint="go" placeholder="Your name" />{no && <p class="err" role="alert">{W.nopes[no] || W.nopes.odd}</p>}{no === 'taken' && extra !== undefined && <Btn k="ink wide" onClick={() => send(name.trim(), true).then((x) => x?.no && setNo(x.no))}>{W.phone.mine}</Btn>}
    <Btn k="go wide" type="submit" disabled={busy}>{busy ? 'One second' : button}</Btn><Btn k="wide quiet" onClick={back}>Back</Btn></div></form></main>
}

function Join({ code: given, sent, home, inn }) {
  const [code, set] = useState(given ? prettyCode(given) : ''), [ok, setOk] = useState(null), [no, setNo] = useState(null), [busy, setBusy] = useState(false)
  const look = async (c) => { const p = plainCode(c); if (!p) return setNo('nocode'); setBusy(true); const x = await call('r/' + p, null, keyFor(p)); setBusy(false); if (x.no) return setNo(x.no); if (x.you) return inn(p, keyFor(p), undefined); setOk({ code: p, ...x }) }
  useEffect(() => { document.body.dataset.spot = 'fridge'; if (given) look(given) }, [])
  if (ok) return <Name button="Join" back={home} extra={<Letters text={prettyCode(ok.code)} class="codeletters" />} send={async (name, me) => { const x = await call(`r/${ok.code}/${me ? 'me' : 'in'}`, { name, tz: tz(), sent: !!sent && ok.code === given }); if (x.no) return x; inn(ok.code, x.key, name) }} />
  return <main class="spot fridge form"><form onSubmit={(e) => { e.preventDefault(); if (!busy) look(code) }}><div class="wall"><label class="big" for="code">What’s the code?</label><p class="lead">It’s two words, and it’s on the phone of whoever started the game.</p>
    <input id="code" class="field" value={code} onInput={(e) => { set(e.target.value); setNo(null) }} autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck={false} enterKeyHint="next" placeholder="LIKE THIS" />{no && <p class="err" role="alert">{W.nopes[no] || W.nopes.odd}</p>}
    <Btn k="go wide" type="submit" disabled={busy || !code.trim()}>{busy ? 'Looking' : 'Next'}</Btn><Btn k="wide quiet" onClick={home}>Back</Btn></div></form></main>
}

// The rulebook on its own page, for paper.
function Rules({ home }) {
  useEffect(() => { document.body.dataset.spot = 'fridge'; document.documentElement.classList.add('reading'); return () => document.documentElement.classList.remove('reading') }, [])
  return <main class="rulespage"><Book /><div class="noprint"><Btn k="ink wide" onClick={() => print()}>Print this</Btn><Btn k="go wide" onClick={home}>Play on your phones</Btn></div></main>
}

try { navigator.serviceWorker?.register('/sw.js').catch(() => {}) } catch {}
render(<App />, document.getElementById('app'))
