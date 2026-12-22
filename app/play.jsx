// Every screen in a game. Which one you see depends on what's happening and which side of it you're on.
import { useState, useEffect, useRef, useMemo } from 'preact/hooks'
import qrcode from 'qrcode-generator'
import * as W from '../game/words.js'
import { list, GOT } from '../game/words.js'
import { Raccoon, Knife, Can, Magnet, MAGNET } from './art.jsx'
import { Btn, Clock, Letters, Lines, Sheet, Slip, Who, buzz, clockTime, dayTime, fullDay, useNow } from './bits.jsx'
import { prettyCode } from '../game/codes.js'
import { aboutHowLong, suggestFinale } from '../game/clock.js'

const Big = ({ children, class: c = '' }) => <h1 class={'big ' + c} aria-live="polite">{children}</h1>
const Spot = ({ k, top, children, foot }) => { useEffect(() => { document.body.dataset.spot = k; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.body).getPropertyValue('--wall').trim() }, [k]); return <main class={'spot ' + k}><div class="wall">{top}</div><div class="scene">{children}</div>{foot && <div class="foot">{foot}</div>}</main> }
const tilts = [-3, 2.4, -1.4, 3, -2.2, 1.6]

// ---------- the whole game on one phone ----------
export function Play({ conn, onLeave, site }) {
  const [st, setSt] = useState(null), [sheet, open] = useState(null), [toast, setToast] = useState(null), [oops, setOops] = useState(null), [seen, setSeen] = useState(() => { try { return JSON.parse(sessionStorage.getItem('nhf.seen') || '{}') } catch { return {} } })
  const heard = useRef(null), bell = useRef(0), sheetRef = useRef(null)
  sheetRef.current = sheet
  useEffect(() => conn.sub(setSt), [conn])
  const v = st?.view, mail = st?.mail || []
  const mark = (k, val = 1) => setSeen((s) => { const n = { ...s, [k]: val }; try { sessionStorage.setItem('nhf.seen', JSON.stringify(n)) } catch {} return n })
  const act = async (a) => { const r = await conn.act(a); if (r?.no) { setOops(W.nopes[r.no] || W.nopes.odd); setTimeout(() => setOops(null), 3200) } return r }
  // somebody wrote to you
  useEffect(() => {
    if (!v) return
    const top = mail[mail.length - 1]?.i ?? -1, h = heard.current
    heard.current = { game: v.game, i: top }
    if (!h || h.game !== v.game) return
    const m = mail.filter((x) => x.i > h.i && x.from !== v.you.id).pop(); if (!m) return
    const at = m.to === 'dead' ? 'dead' : m.to === 'all' ? 'all' : m.from
    if (sheetRef.current?.k === 'talk' && sheetRef.current.to === at) return
    setToast({ ...m, at }); if (m.to === v.you.id) buzz(40)
    clearTimeout(bell.current); bell.current = setTimeout(() => setToast(null), 6500)
  }, [mail, v?.game])
  useWake(v && v.pace !== 'days' && !['lobby', 'over'].includes(v?.stage))
  const mine = v?.you.id, holder = v?.round?.knife === mine && v?.stage === 'knife', risky = v?.stage === 'knife' && v.risk?.includes(mine), cutMe = v?.stage === 'after' && v?.round?.cut === mine
  useEffect(() => { if (holder) buzz([60, 40, 160]); else if (risky) buzz([30, 30, 30, 30, 200]); else if (cutMe) buzz(400) }, [holder, risky, cutMe])
  if (!st) return <Plain>…</Plain>
  if (st.no) return <Plain big={W.nopes[st.no] || W.nopes.gone} mood="oops"><Btn k="ink" onClick={onLeave}>Okay</Btn></Plain>
  if (st.waiting) return <Plain big={st.waiting === 'door' ? W.late.waiting : W.phone.waiting} mood="idle" />
  if (!v) return <Plain big={st.status === 'off' ? W.nopes.net : 'Finding your seat.'} />

  const person = Object.fromEntries(v.people.map((p) => [p.id, p])), name = (id) => person[id]?.name || 'Somebody'
  const N = (id, cap) => (id === mine ? (cap ? 'You' : 'you') : name(id))
  const k = (w) => `${v.code}:${v.game}:${v.round?.n}:${w}`
  const readKey = 'read:' + v.code + v.game + mine, read = seen[readKey] || 0, unread = mail.filter((m) => m.from !== mine && m.i >= read).length, allRead = () => mark(readKey, (mail[mail.length - 1]?.i ?? -1) + 1)
  const g = { v, st, act, open, name, N, person, me: mine, mail, conn, mark, seen, k, offset: st.offset }
  return (
    <div class={'app' + (v.people.length > 9 ? ' many' : '')}>
      <header class="bar">
        <span class="code">{prettyCode(v.code)}</span>
        {v.stage !== 'lobby' && v.stage !== 'over' && <Clock due={v.due} offset={st.offset} hold={!!v.hold} />}
        <span class="tools">
          {v.stage !== 'lobby' && <button type="button" class="chip" onClick={() => { open({ k: 'people' }); allRead() }} aria-label={`Everybody${unread ? `, ${unread} new` : ''}`}>Everybody{unread > 0 && <b class="dot">{unread}</b>}</button>}
          <button type="button" class="chip" onClick={() => open({ k: 'menu' })} aria-label="Menu">•••</button>
        </span>
      </header>
      {st.status === 'off' && <p class="strip" role="status">{W.nopes.net}</p>}
      <Asks {...g} />
      <Screen {...g} site={site} />
      {toast && <button type="button" class="toast" role="status" onClick={() => { setToast(null); allRead(); open({ k: 'talk', to: toast.at }) }}><Magnet m={person[toast.from]?.magnet} /><span><b>{name(toast.from)}{toast.at === 'dead' ? ' to the dead' : ''}: </b>{toast.k === 'got' && <b>“I got you.” </b>}{toast.text}</span></button>}
      {oops && <p class="oops" role="alert">{oops}</p>}
      {v.hold && <div class="shade hold"><div class="sheet"><Raccoon mood="boss" /><h2>{v.hold.by ? W.hold.on(name(v.hold.by)) : W.hold.nobody}</h2><Btn k="ink wide" onClick={() => act({ t: 'unhold' })}>{W.hold.go}</Btn></div></div>}
      {sheet && <Sheets {...g} sheet={sheet} close={() => open(null)} onLeave={onLeave} site={site} />}
    </div>
  )
}
export const Plain = ({ big, mood, children }) => <Spot k="lid" top={big ? <Big>{big}</Big> : null} foot={big ? children : null}><div class="mid"><Raccoon mood={mood} /></div></Spot>

function useWake(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return
    let lock = null, off = false
    const get = async () => { try { if (!off && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen') } catch {} }
    get(); document.addEventListener('visibilitychange', get)
    return () => { off = true; document.removeEventListener('visibilitychange', get); lock?.release?.().catch(() => {}) }
  }, [on])
}

// Things that need a yes from somebody: a latecomer at the door, or one of us on a new phone.
function Asks({ v, act, name, me }) {
  return <>
    {v.doors.map((d) => <div class="ask" role="alert"><p>{W.late.door(d.name)}</p><Btn k="ink" onClick={() => act({ t: 'door', id: d.id, ok: true })}>{W.late.yes}</Btn><Btn onClick={() => act({ t: 'door', id: d.id, ok: false })}>{W.late.no}</Btn></div>)}
    {v.claims.map((c) => <div class="ask" role="alert"><p>{c.seat === me ? W.phone.askYou : W.phone.ask(name(c.seat))}{c.mine && ' ' + W.phone.more}</p>{!c.mine && <Btn k="ink" onClick={() => act({ t: 'claim', id: c.id, ok: true })}>{c.seat === me ? W.phone.yesYou : W.phone.yes}</Btn>}<Btn onClick={() => act({ t: 'claim', id: c.id, ok: false })}>{c.seat === me ? W.phone.noYou : W.phone.no}</Btn></div>)}
  </>
}

function Screen(g) {
  const { v, me, seen, mark, k } = g, r = v.round, [, again] = useState(0)
  if (v.stage === 'lobby') return <Lobby {...g} />
  if (r.n === 1 && r.kind === 'cut' && v.stage === 'save' && !seen[`${v.code}:${v.game}:intro`]) return <Intro done={() => mark(`${v.code}:${v.game}:intro`)} />
  if (v.you.late && !v.you.alive && v.stage !== 'over' && !seen[`${v.code}:${v.game}:late`]) return <Spot k="trash" top={<><Big>{W.late.big}</Big><p class="lead">{W.late.small}</p></>} foot={<Btn k="go wide" onClick={() => mark(`${v.code}:${v.game}:late`)}>{W.late.ok}</Btn>}><div class="mid"><Raccoon mood="grin" vest /></div></Spot>
  if (r.kind === 'back' && v.stage === 'save' && !seen[k('wrong')]) return <Wrong {...g} done={() => mark(k('wrong'))} />
  if (r.tally && !seen[k('count')]) return <Count {...g} key={k('count')} done={() => { mark(k('count')); again((x) => x + 1) }} />
  if (r.tie?.how && r.kind !== 'duel' && !seen[k('floor')]) return <FloorShow {...g} key={k('floor')} done={() => mark(k('floor'))} />
  if (v.stage === 'over') return <End {...g} />
  if (v.stage === 'save') return <Save {...g} key={k('save')} />
  if (v.stage === 'floor') return <Floor {...g} key={k('floorplay')} />
  if (v.stage === 'knife') return r.knife === me ? <Hold {...g} key={k('hold')} /> : v.risk.includes(me) ? <Risk {...g} /> : <Watch {...g} />
  if (v.stage === 'raccoon') return <Boss {...g} />
  if (v.stage === 'after') return v.duel ? <Point {...g} /> : r.cut === me && !r.words ? <Dying {...g} /> : <After {...g} />
  return <Plain big="One second." />
}

// ---------- before ----------
function Square({ text }) {
  const d = useMemo(() => { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x + 2} ${y + 2}h1v1h-1z`; return { p, n: n + 4 } }, [text])
  return <svg class="square" viewBox={`0 0 ${d.n} ${d.n}`} role="img" aria-label="Point a phone camera at this to get in" shape-rendering="crispEdges"><rect width={d.n} height={d.n} fill="#fff" /><path d={d.p} fill="#1b1426" /></svg>
}
function Lobby({ v, act, me, site, open, conn }) {
  const n = v.people.length, host = v.people.find((p) => p.host), iAm = v.you.host, link = `${location.origin}/${prettyCode(v.code).toLowerCase().replace(' ', '-')}`
  const when = v.apart && n > 8 ? v.finale || suggestFinale(v.tz, Date.now(), n) : null
  const send = async () => { try { if (navigator.share) await navigator.share({ title: W.TITLE, text: `No Hard Feelings. The code is ${prettyCode(v.code)}.`, url: link }); else { await navigator.clipboard.writeText(link); open({ k: 'copied', link }) } } catch {} }
  return (
    <Spot k="fridge" top={<><p class="lead">{W.lobby.go(site)}</p><Letters text={prettyCode(v.code)} class="codeletters" /><div class="letin">{!conn.pretend && <Square text={link} />}<div><p>Or point a camera at this.</p><Btn k="small" onClick={send}>{W.lobby.send}</Btn></div></div></>}
      foot={iAm ? <>
        <p class="about">{n === 1 ? W.lobby.alone : n === 2 ? W.lobby.two : when ? W.lobby.days(n, fullDay(when)) : W.lobby.about(n, aboutHowLong(n))}</p>
        <Btn k="go wide" disabled={n < 2} onClick={() => act({ t: 'go' })}>{W.lobby.start}{n > 1 && <small>{W.lobby.startSub}</small>}</Btn></>
        : <p class="about">{W.lobby.waiting(host?.name || 'somebody')}{n > 2 ? ' ' + (when ? W.lobby.days(n, fullDay(when)) : W.lobby.about(n, aboutHowLong(n))) : ''}</p>}>
      <ul class="door">{v.people.map((p, i) => <li key={p.id} style={{ '--t': `${tilts[i % 6]}deg` }}><button type="button" class="stuck" onClick={() => (p.id === me ? open({ k: 'magnet' }) : iAm && open({ k: 'kick', id: p.id }))} aria-label={p.id === me ? `${p.name}. ${W.lobby.magnet}` : p.name}><Magnet m={p.magnet} /><span class="nm">{p.name}</span></button></li>)}</ul>
      <p class="hint">{W.lobby.magnet}.</p>
      {iAm && (n === 2 ? <Stake v={v} act={act} /> : n > 2 && <fieldset class="where"><legend>{W.lobby.where}</legend><Btn k={!v.apart ? 'ink' : ''} aria-pressed={!v.apart} onClick={() => act({ t: 'where', apart: false })}>{W.lobby.yes}</Btn><Btn k={v.apart ? 'ink' : ''} aria-pressed={v.apart} onClick={() => act({ t: 'where', apart: true })}>{W.lobby.no}</Btn><small>{W.lobby.call}</small></fieldset>)}
    </Spot>
  )
}
function Stake({ v, act }) {
  const [own, set] = useState('')
  return <fieldset class="stake"><legend>{W.lobby.stake}</legend><div class="opts">{W.lobby.stakes.map((s) => <Btn k={'small ' + (v.stake === s ? 'ink' : '')} aria-pressed={v.stake === s} onClick={() => act({ t: 'stake', text: s })}>{s}</Btn>)}<Btn k={'small ' + (!v.stake ? 'ink' : '')} aria-pressed={!v.stake} onClick={() => act({ t: 'stake', text: '' })}>{W.lobby.pride}</Btn></div>
    <form class="own" onSubmit={(e) => { e.preventDefault(); act({ t: 'stake', text: own }) }}><input value={own} maxLength={40} onInput={(e) => set(e.target.value)} placeholder="Or type it" aria-label="Loser has to" /><Btn type="submit" k="small" disabled={!own.trim()}>Set it</Btn></form></fieldset>
}

function Intro({ done }) { return <Spot k="table" top={<><Big>{W.intro.first.big}</Big><p class="lead">{W.intro.first.small}</p></>} foot={<Btn k="go wide" onClick={done}>{W.intro.first.ok}</Btn>}><div class="mid pop"><Raccoon mood="grin" /></div></Spot> }
function Wrong({ v, N, me, done }) { const up = v.round.up.includes(me); useEffect(() => { const t = setTimeout(done, 5200); return () => clearTimeout(t) }, []); return <Spot k="back" top={<><Big>{W.save.back.raccoon}</Big><p class="lead">{up ? W.save.back.up : list(v.round.up.map((x) => N(x))) + ' are in there.'}</p></>} foot={<Btn k="go wide" onClick={done}>Okay</Btn>}><div class="mid"><Can eyes class="shake" /></div></Spot> }

// ---------- save one ----------
function Save({ v, act, open, me, N, name, st, person }) {
  const r = v.round, up = r.up.includes(me), others = r.up.filter((x) => x !== me), mine = v.mine.save, back = r.kind === 'back'
  const [edit, setEdit] = useState(false), [peek, setPeek] = useState(false), last = v.rounds[v.rounds.length - 2]
  const wait = v.waiting || [], done = mine && !edit
  const big = back ? (up ? W.save.back.up : W.save.back.big(others.map(name))) : up ? W.save.up.big : W.save.not.big(others.map(name))
  const small = back ? W.save.back.small : up ? W.save.up.small(others.map(name)) : W.save.not.small
  return (
    <Spot k={back ? 'back' : up ? 'up' : 'table'} top={<>
      {r.lost?.length > 0 && <p class="tiny">{list(r.lost.map(name))} {r.lost.length > 1 ? 'are' : 'is'} gone. It happens.</p>}
      {!back && r.pick && <p class="tiny">{r.pick === me ? W.save.up.picked : W.save.not.picked(name(r.pick))}</p>}
      <Big>{big}</Big><p class="lead">{small}</p></>}
      foot={<>
        {done ? <div class="did"><div><b>{W.save.done}</b><button type="button" class="peek" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setPeek(true)} onKeyUp={() => setPeek(false)}>{peek ? W.save.saved(name(mine)) : W.save.peek}</button></div><Btn k="small" onClick={() => setEdit(true)}>{W.save.change}</Btn></div> : <p class="tiny">{v.you.alive || back ? (up ? W.save.up.one : W.save.not.one) : W.save.dead + ' ' + W.save.not.one}</p>}
        {(done || v.you.alive) && <p class="waiting">{wait.includes(me) && wait.length === 1 ? W.save.onyou : W.save.waiting(wait.filter((x) => x !== me).map(name))}</p>}
        {up && <Btn k="wide" onClick={() => open({ k: 'beg' })}>{W.save.beg}</Btn>}
      </>}>
      {up && <Slip name={name(me)} you tilt={-2} class="top" />}
      <div class="rows">{others.map((id, i) => <div class="row" key={id}>
        <Slip name={name(id)} tilt={tilts[i]} style={{ '--i': i, '--t': `${tilts[i]}deg` }} class="fly" />
        <div class="acts">{!done && <Btn k="go" onClick={async () => { const x = await act({ t: 'save', who: id }); if (!x?.no) { setEdit(false); buzz(20) } }}>{W.save.save}<span class="sr"> {name(id)}</span></Btn>}
          <Btn class="gotbtn" onClick={() => open({ k: 'got', to: id })}>{v.mine.told.includes(id) ? '✓ ' : ''}{GOT}<span class="sr"> to {name(id)}</span></Btn></div></div>)}</div>
      {last?.words?.fact && <LastWords r={last} name={name} N={N} small />}
    </Spot>
  )
}
const LastWords = ({ r, name, N, small }) => <figure class={'note' + (small ? ' smallnote' : '')}><figcaption>{W.after.words(name(r.words.by))}</figcaption><blockquote>{W.fact(r.words, N)}</blockquote><b>{W.after.real}</b></figure>

// ---------- the count ----------
function Count({ v, name, me, done, person }) {
  const r = v.round, t = v.truth?.find((x) => x.n === r.n), total = Object.values(r.tally).reduce((a, b) => a + b, 0)
  const order = useMemo(() => { const left = { ...r.tally }, on = Object.fromEntries(r.up.map((x) => [x, 0])), out = []; while (out.length < total) { const x = r.up.filter((u) => left[u] > 0).sort((a, b) => on[a] - on[b])[0]; left[x]--; on[x]++; out.push(x) } return out }, [])
  const real = useMemo(() => { const o = {}; if (t) for (const [w, x] of Object.entries(t.saves)) (o[x] ||= []).push(w); return o }, [])
  const [n, set] = useState(0), all = n >= total + 2, gap = Math.max(110, Math.min(520, 2600 / Math.max(1, total)))
  useEffect(() => { const i = setTimeout(() => (n < total + 2 ? (set(n + 1), n < total && buzz(12)) : done()), n < total ? gap : n < total + 2 ? 420 : 2600); return () => clearTimeout(i) }, [n])
  const lead = r.lead || [], back = v.people.find((p) => p.back === r.n)?.id, big = !all ? W.count.big : r.kind === 'back' ? (back === me ? 'You’re back from the dead.' : `${name(back)}’s back from the dead.`) : lead.length > 1 ? W.count.tie(lead.map((x) => (x === me ? 'You' : name(x)))) : lead[0] === me ? W.count.you : W.count.most(name(lead[0]))
  const got = {}; for (const x of order.slice(0, n)) got[x] = (got[x] || 0) + 1
  return <Spot k={r.kind === 'back' ? 'back' : 'table'} top={<><Big>{big}</Big><p class="lead">{all ? (t ? W.count.dead : lead.length > 1 && r.kind === 'back' ? W.count.coin(lead.map(name)) : '') : W.count.small}</p></>} foot={<Btn k="wide" onClick={done}>Okay</Btn>}>
    <div class="counting">{r.up.map((id, i) => <Slip name={name(id)} you={id === me} tilt={tilts[i]} class={all && lead.includes(id) ? 'won' : all ? 'lost' : ''} magnets={Array.from({ length: got[id] || 0 }, (_, j) => <Magnet key={j} plain={!t} m={t && person[real[id]?.[j]]?.magnet} label={t ? name(real[id]?.[j]) : 'a save'} class="land" />)} />)}</div>
  </Spot>
}

// ---------- the Knife ----------
const Inbox = ({ mail, r, me, name, person }) => { const m = mail.filter((x) => x.n === r.n && x.to === me && x.k !== 'got' && x.at >= 0).slice(-3); return m.length ? <ul class="inbox">{m.map((x) => <li key={x.i}><Magnet m={person[x.from]?.magnet} /><span><b>{name(x.from)}: </b>{x.text}</span></li>)}</ul> : null }

function Hold({ v, act, name, N, me, mail, person }) {
  const r = v.round, opts = v.risk, box = useRef(), [cut, setCut] = useState(null), [ask, setAsk] = useState(null), back = r.kind === 'back', nobody = v.living === v.people.length
  const drag = useRef(null), blade = useRef()
  const doCut = (id) => { if (cut) return; setCut(id); setAsk(null); buzz([20, 30, 120]); setTimeout(async () => { const x = await act({ t: 'cut', who: id }); if (x?.no) setCut(null) }, 650) }
  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, on: null }; blade.current.classList.add('held') }
  const move = (e) => {
    const d = drag.current; if (!d || cut) return
    blade.current.style.transform = `translate(${e.clientX - d.x}px, ${e.clientY - d.y}px) rotate(-8deg)`
    const b = blade.current.getBoundingClientRect(), tip = { x: b.left + b.width * 0.55, y: b.top + b.height * 0.16 }
    let over = null
    for (const el of box.current.querySelectorAll('[data-cut]')) { const q = el.getBoundingClientRect(); if (tip.x > q.left && tip.x < q.right && tip.y > q.top - 6 && tip.y < q.bottom + 6) { over = el.dataset.cut; if (!d.on || d.on.id !== over) d.on = { id: over, x: tip.x, y: tip.y, w: q.width, h: q.height }; else if (Math.abs(tip.x - d.on.x) > d.on.w * 0.45 || Math.abs(tip.y - d.on.y) > d.on.h * 0.6) { drag.current = null; blade.current.classList.remove('held'); return doCut(over) } } }
    if (!over) d.on = null
  }
  const up = () => { drag.current = null; if (blade.current) { blade.current.style.transform = ''; blade.current.classList.remove('held') } }
  return (
    <Spot k="board" top={<><Big>{back ? W.knife.backBig : W.knife.big(opts.map(name))}</Big><p class="lead">{v.gotYou && W.knife.said(v.gotYou.said.length, v.gotYou.meant)} {W.knife.look}</p></>}
      foot={ask === 'hand' ? <div class="sure"><p>{W.knife.handWarn(name(me), nobody)}</p><Btn k="ink" onClick={() => act({ t: 'hand' })}>{W.knife.handYes}</Btn><Btn onClick={() => setAsk(null)}>{W.knife.no}</Btn></div>
        : ask ? <div class="sure"><p>{W.knife.sure(name(ask))}</p><Btn k="red" onClick={() => doCut(ask)}>{W.knife.cut(name(ask))}</Btn><Btn onClick={() => setAsk(null)}>{W.knife.no}</Btn></div>
          : <Btn k="wide quiet" onClick={() => setAsk('hand')}>{W.knife.hand}</Btn>}>
      <Inbox mail={mail} r={r} me={me} name={name} person={person} />
      <div class={'chop n' + Math.min(4, opts.length)} ref={box}>
        {opts.map((id, i) => <button type="button" class={'cutme' + (cut === id ? ' cutting' : '')} data-cut={id} key={id} onClick={() => setAsk(id)} aria-label={W.knife.cut(name(id))}><Slip name={name(id)} tilt={tilts[i % 6]} /><span class="half" aria-hidden="true"><Slip name={name(id)} tilt={tilts[i % 6]} /></span></button>)}
      </div>
      {opts.length > 4 ? <p class="dragme">{W.knife.tapOne}</p> : <><p class="dragme">{W.knife.drag}</p><div class="blade" ref={blade} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><Knife /></div></>}
    </Spot>
  )
}
function Risk({ v, name, me, open, mail, person }) {
  const r = v.round, other = v.risk.filter((x) => x !== me)
  return <Spot k="risk" top={<><Big>{W.risk.big(name(r.knife), other.length === 1 ? other.map(name) : [])}</Big><p class="lead">{v.gotYou && W.knife.said(v.gotYou.said.length, v.gotYou.meant)}</p></>}
    foot={<><Btn k="ink wide" onClick={() => open({ k: 'line', kind: 'beg', to: r.knife, title: W.risk.beg })}>{W.risk.beg}</Btn><Btn k="wide" onClick={() => open({ k: 'line', kind: 'nice', to: r.knife, title: W.risk.nice })}>{W.risk.nice}</Btn></>}>
    <div class="hanging"><div class="swing"><Knife /></div><Slip name={name(me)} you tilt={-2} /></div>
  </Spot>
}
function Watch({ v, name, N, open, me }) {
  const r = v.round, two = v.risk.length <= 3
  return <Spot k={v.you.alive ? 'table' : 'trash'} top={<><Big>{W.watch.big(name(r.knife), v.risk.map(name))}</Big><p class="lead">{v.you.alive ? W.watch.small : W.watch.dead}</p></>}
    foot={<><Btn k="ink wide" onClick={() => open({ k: 'line', kind: 'stir', to: r.knife, title: W.watch.stir })}>{W.watch.stir}</Btn>{!v.you.alive && <Btn k="wide" onClick={() => open({ k: 'truth' })}>{W.end.all}</Btn>}</>}>
    {two ? <div class="onboard">{v.risk.map((id, i) => <Slip name={name(id)} tilt={tilts[i]} />)}<Knife class="lying" /></div> : <div class="mid"><Knife class="lying" /></div>}
    {!v.you.alive && <TruthNow v={v} N={N} />}
  </Spot>
}
// for the dead: this round's lies, first
function TruthNow({ v, N }) {
  const t = v.truth?.[v.truth.length - 1]; if (!t) return null
  const f = Object.keys({ ...t.told, ...t.saves }).map((w) => ({ who: w, saved: t.saves[w] || null, broke: (t.told[w] || []).filter((x) => x !== t.saves[w]) })).filter((x) => x.broke.length)
  return <ul class="lies">{f.length ? f.slice(0, 6).map((x) => <li>{W.fact(x, N)}</li>) : <li>Nobody lied this round. Boring.</li>}</ul>
}

// ---------- the Knife on the floor ----------
const Rules = ({ rows }) => <dl class="rules">{rows.map(([a, b]) => <div><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
function Floor({ v, act, name, N, me, open, offset, mail, person }) {
  const r = v.round, t = r.tie, last = r.kind === 'last', duel = r.kind === 'duel', in_ = t.who.includes(me), others = t.who.filter((x) => x !== me), three = t.who.length === 3, nobody = v.people.every((p) => p.alive)
  const now = useNow(200) + offset, wait = Math.max(0, Math.ceil((v.opens - now) / 1000))
  const rows = W.floor.rules({ kind: r.kind, you: in_, three, third: t.third === me ? 'you' : t.third && name(t.third), nobody })
  const deadHere = !v.you.alive, lie = last && deadHere
  const big = duel ? W.floor.duel : in_ ? (last ? W.floor.lastYou(name(others[0])) : W.floor.tieYou(others.map(name))) : lie ? W.floor.dead : last ? W.floor.last(t.who.map(name)) : W.floor.tie(t.who.map(name))
  return (
    <Spot k={lie ? 'trash floorish' : 'floor'} top={<><Big>{big}</Big>{lie ? <p class="lead">{W.floor.deadWhy(v.people.filter((p) => !p.alive).length)}</p> : <Rules rows={rows} />}{duel && <><p class="lead">{W.floor.first}</p><Score v={v} name={name} N={N} /></>}</>}
      foot={in_ ? (v.mine.tap ? <p class="waiting big2">{W.floor.done} {W.floor.waiting(others.map(name))}</p> : <>
        <p class="tiny">{W.floor.talk} {W.floor.noTap}</p>
        <div class="pair"><Btn k="red" disabled={wait > 0} onClick={() => act({ t: 'tap', v: 'grab' })}>{W.floor.grab}</Btn><Btn disabled={wait > 0} onClick={() => act({ t: 'tap', v: 'leave' })}>{W.floor.leave}</Btn></div>
        {wait > 0 && <p class="waiting">{W.floor.wait}. 0:{String(wait).padStart(2, '0')}</p>}
        {!duel && <div class="pair small">{others.map((id) => <Btn onClick={() => open({ k: 'line', kind: 'leave', to: id, title: `Promise ${name(id)} something` })}>Promise {name(id)} something</Btn>)}</div>}</>)
        : <>{t.third === me && <p class="tiny">{W.floor.third}</p>}<div class="pair">{t.who.slice(0, 3).map((id) => <Btn k="ink" onClick={() => open({ k: 'line', kind: 'grab', to: id, title: `Tell ${name(id)}` })}>Tell {name(id)}</Btn>)}</div></>}>
      {lie ? <ul class="lies">{t.who.map((id) => <li>{W.floor.record(name(id), v.liars?.[id]?.said || 0, v.liars?.[id]?.meant || 0)}</li>)}</ul> : null}
      <div class="tiles"><div class="lino" /><Slip name={duel && !in_ ? name(t.who[0]) : name(t.who[0])} you={t.who[0] === me} tilt={-5} class="left" /><Knife class="onfloor" /><Slip name={name(t.who[1])} you={t.who[1] === me} tilt={4} class="right" />{three && <Slip name={name(t.who[2])} you={t.who[2] === me} tilt={-2} class="mid3" />}</div>
      {in_ && !duel && <Inbox mail={mail} r={r} me={me} name={name} person={person} />}
    </Spot>
  )
}
const Score = ({ v, name, N }) => <p class="score">{Object.entries(v.duel.score).map(([id, n]) => <span><b>{n}</b> {id === 'raccoon' ? 'Raccoon' : N(id, true)}</span>)}</p>
function tieLine(r, me, name) { const t = r.tie, g = t.who.filter((x) => t.taps[x] === 'grab'), l = t.who.filter((x) => t.taps[x] !== 'grab'), n = (x) => (x === me ? 'You' : name(x)), you = t.who.includes(me); return t.who.length === 3 && g.length !== 1 ? W.floor.result.three(g.map(n)) : g.length === 1 ? W.floor.result.one(n(g[0]), l.map((x) => (x === me ? 'you' : name(x)))).replace(/\. (.)/g, (_, c) => '. ' + c.toUpperCase()) : g.length ? (you ? W.floor.result.allYou : W.floor.result.all) : you ? W.floor.result.bothYou : W.floor.result.both }
function FloorShow({ v, name, me, done }) {
  const r = v.round, t = r.tie, last = r.kind === 'last', [on, set] = useState(false)
  useEffect(() => { const a = setTimeout(() => { set(true); buzz([30, 40, 90]) }, 1500), b = setTimeout(done, last ? 5200 : 4600); return () => { clearTimeout(a); clearTimeout(b) } }, [])
  const what = last ? '' : t.how === 'one' ? `${t.grab?.[0] === me || t.who.find((x) => t.taps[x] === 'grab') === me ? 'You get' : name(t.who.find((x) => t.taps[x] === 'grab')) + ' gets'} the Knife.` : t.how === 'both' ? `They’re both safe. ${t.third === me ? 'You’re' : name(t.third) + '’s'} cut.` : 'The raccoon’s got it now.'
  return <Spot k="floor" top={<><Big>{on ? tieLine(r, me, name) : 'Hands up.'}</Big><p class="lead">{on ? what : 'Three. Two. One.'}</p></>} foot={<Btn k="wide" onClick={done}>Okay</Btn>}>
    <div class="tiles"><div class="lino" />{t.who.map((id, i) => <Slip name={name(id)} you={id === me} tilt={[-5, 4, -2][i]} class={['left', 'right', 'mid3'][i]}>{on && <span class={'tag ' + t.taps[id]}>{t.taps[id] === 'grab' ? 'grabbed it' : 'left it'}</span>}</Slip>)}<Knife class="onfloor" /></div></Spot>
}
function Point({ v, act, name, N, me }) {
  const r = v.round, ok = v.ready?.includes(me)
  return <Spot k="floor" top={<><Big>{tieLine(r, me, name)}</Big><p class="lead">{r.tie.how === 'one' ? `One point.` : r.tie.how === 'both' ? 'A point each. Sweet. Suspicious.' : 'The raccoon gets a point. He’s not even trying.'}</p><Score v={v} name={name} N={N} /></>} foot={<Btn k="go wide" disabled={ok} onClick={() => act({ t: 'next' })}>{ok ? 'Waiting on ' + name(r.up.find((x) => x !== me)) : 'Go again'}</Btn>}><div class="mid"><Raccoon mood={r.tie.how === 'raccoon' ? 'grin' : 'oops'} /></div></Spot>
}

// ---------- the raccoon has the Knife ----------
function Boss({ v, act, name, me, open }) {
  const r = v.round, deadMe = !v.you.alive, why = r.handed ? W.raccoon.why.handed(name(r.handed)) : r.unused ? W.raccoon.why.unused(name(r.unused)) : r.tie?.who.length === 3 ? W.raccoon.why.three : W.raccoon.why.tie, n = {}
  if (deadMe) for (const x of Object.values(v.orders || {})) n[x] = (n[x] || 0) + 1
  const at = v.risk.includes(me), others = v.risk.filter((x) => x !== me)
  if (deadMe) return <Spot k="trash" top={<><Big>{W.raccoon.dead}</Big><p class="lead">{why} {W.raccoon.deadSmall}</p></>} foot={<Btn k="wide" onClick={() => open({ k: 'talk', to: 'dead' })}>Talk to the dead</Btn>}>
    <div class="bossrow"><Raccoon mood="boss" vest paws={false} /><Knife class="his" /></div>
    <div class="picks">{v.risk.map((id) => <Btn k={v.mine.order === id ? 'red' : ''} aria-pressed={v.mine.order === id} onClick={() => act({ t: 'order', who: id })}>{name(id)}{n[id] ? <b class="dot">{n[id]}</b> : null}</Btn>)}</div></Spot>
  return <Spot k={at ? 'risk' : 'table'} top={<><Big>{at ? (v.risk.length > 3 ? W.raccoon.youAll : W.raccoon.you(others.map(name))) : W.raccoon.living}</Big><p class="lead">{why} {at ? W.raccoon.youSmall : W.raccoon.livingSmall(v.risk.map(name))}</p></>}
    foot={at && <Btn k="ink wide" onClick={() => open({ k: 'line', kind: 'beg', to: 'dead', title: W.raccoon.beg })}>{W.raccoon.beg}</Btn>}><div class="mid"><Raccoon mood="boss" /><Knife class="his" /></div></Spot>
}

// ---------- somebody's dead ----------
function Dying({ v, act, name, N, me }) {
  const r = v.round, how = cutLine(r, me, name, N), f = v.trueThings || [], [all, set] = useState(false), tag = (x) => (x.broke.includes(me) ? W.dead.lied : x.broke.length ? W.dead.liedOther : x.saved === me ? W.dead.saved : W.dead.other)
  return <Spot k="trash" top={<><p class="tiny">{how}</p><Big>{W.dead.big}</Big><p class="lead">{f.length ? W.dead.small : W.dead.nothing}</p></>} foot={<Btn k="wide quiet" onClick={() => act({ t: 'words', fact: 'none' })}>{W.dead.none}</Btn>}>
    <ul class="things">{(all ? f : f.slice(0, 5)).map((x) => <li><button type="button" class="note thing" onClick={() => act({ t: 'words', fact: x.id })}><small>{tag(x)}{x.n !== v.round.n ? `, round ${x.n}` : ''}</small>{W.fact(x, N)}<b>{W.dead.show}</b></button></li>)}</ul>
    {!all && f.length > 5 && <Btn k="wide" onClick={() => set(true)}>{f.length - 5} more true things</Btn>}
  </Spot>
}
const cutLine = (r, me, name, N) => (r.how === 'floor' ? W.after.cut.floor(null, r.cut === me ? 'you' : name(r.cut)).replace('you’s', 'You’re') : r.how === 'raccoon' ? W.after.cut.raccoon(null, N(r.cut), r.chance) : W.after.cut.knife(N(r.by, true), N(r.cut)))
function After({ v, act, name, N, me, open }) {
  const r = v.round, deadMe = !v.you.alive, words = r.words, next = { last: [W.dead.last, W.after.last], three: [W.dead.three, W.after.three], back: [W.dead.back, W.after.back], pick: [null, W.after.next] }[v.next] || [null, ''], n = {}
  const how = cutLine(r, me, name, N)
  if (deadMe) for (const x of Object.values(v.picks || {})) n[x] = (n[x] || 0) + 1
  const others = v.people.filter((p) => !p.alive && p.id !== me && !p.left)
  return <Spot k={deadMe ? 'trash' : 'table'} top={<><Big>{deadMe && v.canPick && (words || r.cut === me) ? W.dead.pick : how}</Big><p class="lead">{deadMe && v.canPick && (words || r.cut === me) ? W.dead.pickSmall : r.how === 'knife' ? W.after.nhf : ''}</p></>}
    foot={deadMe ? <><Btn k="wide" onClick={() => open({ k: 'talk', to: 'dead' })}>Talk to the dead</Btn><Btn k="wide quiet" onClick={() => open({ k: 'truth' })}>{W.end.all}</Btn></> : <p class="waiting">{words ? next[1] : W.after.calm}</p>}>
    {deadMe && v.canPick && <div class="picks">{v.canPick.map((id) => <Btn k={v.mine.pick === id ? 'go' : ''} aria-pressed={v.mine.pick === id} onClick={() => act({ t: 'pick', who: id })}>{name(id)}{n[id] ? <b class="dot">{n[id]}</b> : null}</Btn>)}</div>}
    {words?.fact ? <LastWords r={r} name={name} N={N} /> : words ? <p class="lead center">{W.after.none(name(r.cut))}</p> : r.cut !== me && <div class="mid"><Can eyes /><p class="lead center">{W.after.picking(name(r.cut))}</p></div>}
    {deadMe && next[0] && <p class="lead center">{next[0]}</p>}
    {deadMe && r.cut === me && <div class="job"><Raccoon mood="grin" vest /><p>{W.dead.works} {W.dead.job}</p><p>{others.length ? W.dead.company(others.map((p) => p.name)) : W.dead.first}</p></div>}
  </Spot>
}

// ---------- the end ----------
function End({ v, act, name, N, me, open }) {
  const res = v.result, won = res.who.includes(me), duel = !!v.duel, two = v.round.up, rac = duel && res.how === 'dead', loser = two.find((x) => !res.who.includes(x))
  const big = rac ? W.end.raccoon : res.how === 'both' ? W.end.both(res.who.map((x) => N(x, x === res.who[0]))) : res.how === 'dead' ? (won ? W.end.dead : W.end.notdead) : res.how === 'nobody' ? W.end.nobody : res.how === 'alone' ? W.end.alone(N(res.who[0], true)).replace('You wins', 'You win') : won ? W.end.you : W.end.one(name(res.who[0]))
  const small = res.how === 'both' ? (won ? W.end.bothYou : W.end.bothSmall) : res.how === 'dead' && !duel ? `${W.end.bothGrab} ${W.end.losers(two.map((x) => name(x)))}` : res.how === 'one' && !duel ? `${W.end.oneSmall(N(res.who[0], true), N(loser, true))} ${W.end.nhf}` : W.end.nhf
  const stake = duel && v.stake ? (rac ? W.end.stakeRaccoon(v.stake) : res.how === 'both' ? W.end.stakeBoth(v.stake) : W.end.stakeOne(name(loser), v.stake)) : null
  const lied = {}; for (const t of v.truth || []) for (const [w, told] of Object.entries(t.told || {})) if (told.includes(me) && t.saves[w] !== me && w !== me) lied[w] = (lied[w] || 0) + 1
  const toldMe = (v.truth || []).some((t) => Object.values(t.told || {}).some((x) => x.includes(me)))
  const a = v.awards || {}, aw = []
  if (a.liar) aw.push(W.end.liar(name(a.liar.id), a.liar.said, a.liar.meant)); else if (!duel && v.people.length > 3) aw.push(W.end.boring)
  if (a.honest?.length) aw.push(W.end.honest(a.honest.map(name)))
  if (a.nice) aw.push(W.end.nice(name(a.nice[0]), a.nice[1]))
  if (a.knife && a.knife[1] > 1) aw.push(W.end.knife(name(a.knife[0]), a.knife[1]))
  if (a.raccoon > 1) aw.push(W.end.raccoonCut(a.raccoon)); else if (a.quiet?.length) aw.push(W.end.quiet(a.quiet.map(name)))
  useEffect(() => { if (won) buzz([60, 60, 60, 60, 300]) }, [])
  const again = v.people.filter((p) => p.again).length
  return <Spot k={res.how === 'dead' || rac || res.how === 'nobody' ? 'trash won' : 'fridge won'} top={<><Big class="end">{big}</Big>{duel && v.round.tie?.how && <p class="lead">{tieLine(v.round, me, name)}</p>}<p class="lead">{small}</p>{stake && <p class="stakeline">{stake}</p>}{duel && <Score v={v} name={name} N={N} />}</>}
    foot={<><Btn k="go wide" disabled={v.you.again} onClick={() => act({ t: 'again' })}>{v.you.again ? 'Waiting for the others' : W.end.again}</Btn>{!duel && <Btn k="wide" onClick={() => open({ k: 'truth' })}>{W.end.all}</Btn>}</>}>
    {res.how === 'dead' || rac || res.how === 'nobody' ? <div class="mid party"><Raccoon mood="grin" vest /></div> : <div class="trophy">{res.who.map((x, i) => <Slip name={name(x)} you={x === me} tilt={i ? 4 : -4} />)}</div>}
    {!duel && <div class="after">{Object.keys(lied).length ? <section class="paper"><h2>{W.end.liedTo}</h2><ul>{Object.entries(lied).sort((x, y) => y[1] - x[1]).map(([w, k]) => <li>{name(w)}{k > 1 ? `, ${W.times(k)}` : ''}</li>)}</ul></section> : toldMe ? <p class="lead center">{W.end.neverLied}</p> : null}
      {aw.length > 0 && <ul class="awards">{aw.map((x) => <li>{x}</li>)}</ul>}</div>}
  </Spot>
}

// ---------- things that slide up ----------
function Sheets(g) {
  const { sheet: s, close, v, act, name, N, me, open, mail, person, mark, conn, onLeave, site } = g
  if (s.k === 'got') return <Sheet title={`Tell ${name(s.to)} ${GOT}`} onClose={close}><p class="tiny">{W.save.means}</p><Lines kind="got" front="I got you." onSend={(text, made) => { act({ t: 'got', to: s.to, text, made }); close() }} /></Sheet>
  if (s.k === 'line') return <Sheet title={s.title} onClose={close}><Lines kind={s.kind} onSend={(text, made) => { act({ t: 'note', to: s.to, text, made, k: ['beg', 'nice', 'stir'].includes(s.kind) ? s.kind : 'note' }); close() }} /></Sheet>
  if (s.k === 'beg') return s.to ? <Sheet title={`Beg ${name(s.to)}`} onClose={close}><Lines kind="plea" onSend={(text, made) => { act({ t: 'note', to: s.to, text, made, k: 'beg' }); close() }} /></Sheet> : <Sheet title={W.save.beg} onClose={close}><div class="picks">{v.people.filter((p) => p.id !== me && !p.left).map((p) => <Btn onClick={() => open({ k: 'beg', to: p.id })}><Who p={p} /></Btn>)}</div></Sheet>
  if (s.k === 'magnet') return <Sheet title="Pick your magnet" onClose={close}><div class="maggrid">{MAGNET.map(([label], i) => { const taken = v.people.some((p) => p.magnet === i && p.id !== me); return <button type="button" disabled={taken} aria-pressed={person[me].magnet === i} aria-label={label + (taken ? ', taken' : '')} onClick={() => { act({ t: 'magnet', m: i }); close() }}><Magnet m={i} /></button> })}</div></Sheet>
  if (s.k === 'kick') return <Sheet title={`Take ${name(s.id)} off the list?`} onClose={close}><Btn k="red wide" onClick={() => { act({ t: 'kick', id: s.id }); close() }}>Take them off</Btn><Btn k="wide" onClick={close}>Never mind</Btn></Sheet>
  if (s.k === 'copied') return <Sheet title="Link copied" onClose={close}><p>{s.link}</p><Btn k="ink wide" onClick={close}>Okay</Btn></Sheet>
  if (s.k === 'truth') return <Truth {...g} />
  if (s.k === 'how') return <Sheet title={W.home.how} onClose={close}><How /></Sheet>
  if (s.k === 'people') return <Sheet title="Everybody" onClose={close}><People {...g} /></Sheet>
  if (s.k === 'talk') return <Talk {...g} key={s.to} />
  if (s.k === 'menu') return <Sheet title={prettyCode(v.code)} onClose={close}><div class="menu">
    {v.pace !== 'days' && !['lobby', 'over'].includes(v.stage) && <Btn k="wide" onClick={() => { act({ t: 'hold' }); close() }}>{W.hold.ask}</Btn>}
    <Btn k="wide" onClick={() => open({ k: 'how' })}>{W.home.how}</Btn>
    {!conn.pretend && <p class="tiny">Somebody’s late? They open {site} and type {prettyCode(v.code)}.</p>}
    {s.sure ? <div class="sure"><p>{v.stage === 'lobby' || v.stage === 'over' || conn.pretend ? 'Leave this game?' : 'You’ll be dead. It’s roomy.'}</p><Btn k="red" onClick={async () => { if (!conn.pretend) await act({ t: 'bye' }); onLeave() }}>Leave</Btn><Btn onClick={close}>Stay</Btn></div> : <Btn k="wide quiet" onClick={() => open({ k: 'menu', sure: true })}>I have to go</Btn>}
  </div></Sheet>
  return null
}
export const How = () => <ol class="how">{W.how.map(([a, b]) => <li><b>{a}</b> {b}</li>)}</ol>

function People({ v, name, me, mail, open, seen }) {
  const r = v.round, say = (p) => (p.left ? 'had to go' : !p.alive ? (p.late ? 'came late, so dead' : p.died?.how === 'knife' ? `cut by ${p.died.by === me ? 'you' : name(p.died.by)}, round ${p.died.n}` : p.died?.how === 'raccoon' ? `cut by the raccoon, round ${p.died.n}` : p.died?.how === 'floor' ? `cut, round ${p.died.n}` : p.died?.how === 'wander' ? 'wandered off' : 'dead') : r?.knife === p.id && v.stage === 'knife' ? 'has the Knife' : r?.up.includes(p.id) && !['after', 'over'].includes(v.stage) ? 'up now' : p.trash ? 'name’s in the trash' : 'been up')
  const last = (id) => mail.filter((m) => (id === 'dead' || id === 'all' ? m.to === id : (m.from === id && m.to === me) || (m.to === id && m.from === me))).slice(-1)[0]
  const row = (id, magnet, label, sub, off) => { const m = last(id); return <li class={off ? 'off' : ''}><button type="button" onClick={() => open({ k: 'talk', to: id })}>{magnet}<span class="mainline"><b>{label}</b><small>{sub}</small>{m && <small class="lastline">{m.from === me ? 'You: ' : ''}{m.k === 'got' ? '“I got you.” ' : ''}{m.text}</small>}</span></button></li> }
  return <ul class="people">
    {v.apart && row('all', <span class="ic">📣</span>, 'Everybody', 'one big chat')}
    {row('dead', <Raccoon class="mini" paws={false} />, 'The dead', v.you.alive ? 'slide a note under the lid' : 'just us in here')}
    {v.people.filter((p) => p.alive && p.id !== me).map((p) => row(p.id, <Magnet m={p.magnet} />, p.name, say(p)))}
    {v.people.filter((p) => !p.alive && p.id !== me).map((p) => row(p.id, <Magnet m={p.magnet} />, p.name, say(p), true))}
  </ul>
}
function Talk({ sheet, v, name, me, mail, act, close, person }) {
  const to = sheet.to, end = useRef(), [t, set] = useState(''), all = mail.filter((m) => (to === 'dead' || to === 'all' ? m.to === to : (m.from === to && m.to === me) || (m.to === to && m.from === me)))
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [all.length])
  const title = to === 'dead' ? 'The dead' : to === 'all' ? 'Everybody' : name(to)
  return <Sheet title={title} onClose={close} class="talk">{to === 'dead' && v.you.alive && <p class="tiny">They can read this. You can’t read them.</p>}
    <div class="msgs">{all.map((m) => <p class={'msg' + (m.from === me ? ' me' : '')} key={m.i}>{(to === 'dead' || to === 'all') && m.from !== me && <b class="from">{name(m.from)}</b>}{m.k === 'got' && <b>“I got you.” </b>}{m.text}{m.made ? <span class="made" title="ready-made">✂</span> : null}</p>)}{!all.length && <p class="tiny">Nothing yet. Go on.</p>}<div ref={end} /></div>
    <form class="own" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; act({ t: 'note', to, text: t, k: 'note' }); set('') }}><input value={t} onInput={(e) => set(e.target.value)} maxLength={240} placeholder={`Write to ${title === 'The dead' ? 'the dead' : title === 'Everybody' ? 'everybody' : title}`} aria-label="Your message" enterKeyHint="send" /><Btn k="ink" type="submit" disabled={!t.trim()}>Send</Btn></form></Sheet>
}
function Truth({ v, name, N, close, person }) {
  const rows = (v.truth || []).filter((t) => t.saves && Object.keys({ ...t.saves, ...t.told }).length).slice().reverse()
  return <Sheet title={W.end.all} onClose={close} class="truth">{rows.length ? rows.map((t) => <section><h3>Round {t.n}: {list(t.up.map(name))}{t.cut ? `. ${name(t.cut)} got cut.` : '.'}</h3><ul>{v.people.filter((p) => t.saves[p.id] || t.told[p.id]?.length).map((p) => { const broke = (t.told[p.id] || []).filter((x) => x !== t.saves[p.id]); return <li><Magnet m={p.magnet} /><span><b>{N(p.id, true)}</b> {t.saves[p.id] ? `tried to save ${N(t.saves[p.id])}.` : 'saved nobody.'}{broke.length ? <em> Told {list(broke.map((x) => N(x)))} {GOT}</em> : null}</span></li> })}</ul></section>) : <p>Nothing yet. Somebody has to save somebody first.</p>}</Sheet>
}
