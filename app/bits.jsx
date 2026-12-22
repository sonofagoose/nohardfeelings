// Small parts every screen is made of.
import { useState, useEffect, useRef } from 'preact/hooks'
import { Magnet } from './art.jsx'
import * as W from '../game/words.js'
import * as C from '../game/clock.js'

export const useNow = (ms = 250) => { const [t, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i) }, [ms]); return t }
// whole seconds until a moment on the room's clock
export const useLeft = (at, offset = 0) => { const now = useNow(200) + offset; return at ? Math.max(0, Math.ceil((at - now) / 1000)) : 0 }
// The game's in English, so its days are too. The hours are however this phone likes them.
const LANG = /^en/i.test(navigator.language || '') ? navigator.language : 'en-US'
export const dayTime = (ms, now = Date.now()) => C.dayTime(ms, now, undefined, LANG)
export const fullDay = (ms) => new Intl.DateTimeFormat(LANG, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(ms)
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
export const tilts = [-3, 2.4, -1.4, 3, -2.2, 1.6]
// Everybody's sitting right there, watching where your thumb goes. So every phone puts things in its own order.
const orders = new Map()
let whose = ''
export const mixed = (ids, what) => { const k = whose + ' ' + what + ids; if (!orders.has(k)) orders.set(k, ids.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])); return orders.get(k) }
export const buzz = (p) => { try { navigator.vibrate?.(p) } catch {} }

// The clock at the top, and what it's counting down to.
export function Clock({ v, offset = 0, stage, whose }) {
  const now = useNow() + offset, left = Math.max(0, (v.due || 0) - now), t = left > 20 * 60e3 ? dayTime(v.due, now) : null
  if (!v.due || v.hold) return null
  return <span class="clock" role="timer"><small>{W.clock(stage, whose, t)}</small>{t ? <b class="long">{t}</b> : <b class={left < 21e3 ? 'hurry' : ''}>{mmss(left)}</b>}</span>
}

export const Big = ({ children, class: c = '' }) => <h1 class={'big ' + c} aria-live="polite">{children}</h1>
// Where you are. The whole phone changes with it, so the room can see who's in trouble from across the couch.
export function Spot({ k, top, children, foot }) {
  useEffect(() => { document.body.dataset.spot = k; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.body).getPropertyValue('--wall').trim() }, [k])
  return <main class={'spot ' + k}><div class="wall">{top}</div><div class="scene">{children}</div>{foot && <div class="foot">{foot}</div>}</main>
}

// Plastic letters off a fridge door.
export const Letters = ({ text, class: c = '' }) => (
  <span class={'letters ' + c} role="img" aria-label={text}>
    {text.split(' ').map((w, i) => <span class="word" aria-hidden="true">{[...w].map((ch, j) => <span class={'l l' + ((i * 3 + j * 2 + ch.charCodeAt(0)) % 5)} style={{ '--r': `${((ch.charCodeAt(0) * 7 + j * 13 + i * 5) % 15) - 7}deg`, '--y': `${((ch.charCodeAt(0) * 3 + j * 5) % 7) - 3}px` }}>{ch}</span>)}</span>)}
  </span>
)

// A name on a slip of paper.
export const Slip = ({ name, magnets, you, tilt = 0, class: c = '', children, ...p }) => (
  <div class={'slip ' + c + (you ? ' mine' : '')} style={{ '--t': `${tilt}deg` }} {...p}><span class={'nm' + ([...name].length > 9 ? ' long' : '')}>{name}</span>{you && <span class="thats">That’s you</span>}{magnets && <span class="mags">{magnets}</span>}{children}</div>
)
export const Btn = ({ k = '', class: c = '', ...p }) => <button type="button" class={'btn ' + k + ' ' + c} {...p} />
export const Who = ({ p, children }) => <span class="who"><Magnet m={p.magnet} /><span>{children || p.name}</span></span>

export function Sheet({ title, onClose, children, class: c = '' }) {
  const box = useRef()
  useEffect(() => { const was = document.activeElement; box.current?.focus(); const f = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => { removeEventListener('keydown', f); was?.focus?.() } }, [])
  return <div class="shade" onClick={(e) => e.target === e.currentTarget && onClose()}><div class={'sheet ' + c} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}><div class="sheethead"><h2>{title}</h2><button type="button" class="x" onClick={onClose} aria-label="Close">✕</button></div>{children}</div></div>
}

// What you were typing when something happened is still there when you get back to it.
// It belongs to whoever typed it, even when two people share a phone.
const drafts = new Map()
export const holding = (id) => { whose = id }
export function useDraft(what) { const id = useRef(whose + ' ' + what).current, [t, set] = useState(drafts.get(id) || ''); return [t, (x) => { x ? drafts.set(id, x) : drafts.delete(id); set(x) }] }

const used = new Set()
// Three ready-made lines, three more if you hate those, or type your own.
export function Lines({ kind, id, names, front = '', onSend, placeholder = 'Or type your own' }) {
  const [three, set] = useState(() => W.pull3(kind, used, names)), [own, setOwn] = useDraft(id || kind)
  return (
    <div class="lines">
      {three.map((t) => <button type="button" class="bubble" key={t} onClick={() => { used.add(t); onSend(t, 1) }}>{front && <b>{front} </b>}{t}</button>)}
      <button type="button" class="more" onClick={() => { three.forEach((t) => used.add(t)); set(W.pull3(kind, used, names)) }}>Three more</button>
      <form class="own" onSubmit={(e) => { e.preventDefault(); if (own.trim() || front) { onSend(own.trim(), 0); setOwn('') } }}><input value={own} onInput={(e) => setOwn(e.target.value)} maxLength={240} placeholder={placeholder} aria-label={placeholder} enterKeyHint="send" /><Btn k="ink" type="submit" disabled={!own.trim() && !front}>Send</Btn></form>
    </div>
  )
}

// Something for one person to read to everybody else.
export const Loud = ({ title = W.say.loud, lines }) => <figure class="note loud"><figcaption>{title}</figcaption>{lines.map((l) => <p>{l}</p>)}</figure>
// Who reads it when something happens for the first time: the newest dead person in the room, or whoever
// started the game, or anybody who isn't in the middle of it. Every phone works out the same answer.
export function reads(v, busy = []) {
  const here = v.people.filter((p) => p.here && !p.left && !p.far && !busy.includes(p.id)), dead = here.filter((p) => !p.alive).sort((a, b) => (b.died?.at || 0) - (a.died?.at || 0))
  return (dead[0] || here.find((p) => p.host) || here[0])?.id
}

// Something to say. If they're in the room your phone hands it to you and you say it to their face.
// If they aren't, or you aren't, one tap sends it. Pretend people are in the room too, and a tap is how they hear you.
export function Say({ g, kind, to, names, k = 'note', onSend }) {
  const { v, act, open, near, by, spread, me, name, conn } = g, [again, more] = useState(0), [sent, setSent] = useState(false), dead = to === 'dead', all = to === 'all'
  const face = all ? near : dead ? v.people.some((p) => !p.alive && p.id !== me && by(p.id)) : by(to), away = all && near ? v.people.filter((p) => p.far && !p.left).map((p) => p.name) : []
  const line = W.lineFor(kind, { seed: v.code + v.game + kind, n: v.round?.n || 0, i: v.people.findIndex((p) => p.id === me), of: v.people.length, again }, names)
  const head = !face ? null : dead ? (spread ? W.say.findDead : W.say.dead) : all ? W.say.all : spread ? W.say.find(name(to)) : W.say.face(name(to))
  const send = async () => { const x = await (onSend ? onSend(line, 1) : act({ t: 'note', to, text: line, made: 1, k })); if (!x?.no) setSent(true) }
  return <figure class="line">{head && <figcaption>{head}</figcaption>}<blockquote key={line}>{line}</blockquote>
    <div class="lineacts">
      {(!face || away.length > 0 || conn.pretend) && <Btn k="ink small" disabled={sent} onClick={send}>{face && conn.pretend ? (sent ? W.say.said : W.say.it) : sent ? W.say.sent : away.length ? W.say.too(away) : all ? W.say.sendAll : dead ? W.say.sendDead : W.say.send(name(to))}</Btn>}
      <Btn k="small" onClick={() => { more(again + 1); setSent(false) }}>{W.say.other}</Btn>
      {face && !all && <button type="button" class="more" onClick={() => open({ k: 'talk', to })}>{dead ? W.say.textDead : W.say.text(name(to))}</button>}
    </div></figure>
}
