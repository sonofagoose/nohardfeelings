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

// Private Gut Check tags stored only on this phone (never sent to the server).
const vibeKey = (v) => `nhf.vibe.${v.code}.${v.game}.${v.you.id}`
export function readVibes(v) {
  if (!v) return {}
  try { return JSON.parse(localStorage.getItem(vibeKey(v)) || '{}') || {} } catch { return {} }
}
export function saveVibe(v, id, tag) {
  const cur = readVibes(v)
  if (!tag || cur[id] === tag) delete cur[id]
  else cur[id] = tag
  try { localStorage.setItem(vibeKey(v), JSON.stringify(cur)) } catch {}
  return cur
}

// The single authoritative sticky clock at the top: Pantry > Begging > Floor talk lock > Phase deadline.
export function Clock({ v, offset = 0, stage, whose }) {
  const now = useNow(200) + offset
  if (v.hold) return null
  const r = v.round
  let target = v.due, kind = stage
  if (v.stage === 'knife' && r?.aside && r.aside.until > now) { target = r.aside.until; kind = 'pantry' }
  else if (v.stage === 'knife' && v.opens && v.opens > now) { target = v.opens; kind = 'beg' }
  else if (v.stage === 'floor' && v.opens && v.opens > now) { target = v.opens; kind = 'talk' }
  if (!target) return null
  const left = Math.max(0, target - now), t = left > 20 * 60e3 ? dayTime(target, now) : null
  const urgent = ['pantry', 'beg', 'talk'].includes(kind) ? left <= 10e3 : left < 21e3
  return <span class={'clock' + (kind === 'pantry' ? ' pantry' : kind === 'beg' ? ' begclock' : '')} role="timer"><small>{W.clock(kind, whose, t)}</small>{t ? <b class="long">{t}</b> : <b class={urgent ? 'hurry' : ''}>{mmss(left)}</b>}</span>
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
// Three sides, three cloths: checks, stripes and dots. You can tell them apart from across the room, and without the colours.
export const Cloth = ({ t, class: c = '' }) => <span class={'cloth ' + (t || '') + ' ' + c} aria-hidden="true" />
// A side: its cloth, its name, and who's still on it.
export const SideCard = ({ g, id, mine, big, children }) => { const who = g.on(id), me = who.includes(g.me); return <div class={'sidecard' + (big ? ' big' : '') + (mine ? ' mine' : '')}><Cloth t={id} /><span class="sidewho"><b class="nm">{g.name(id)}</b><small>{me ? W.sides.save.with(who.filter((x) => x !== g.me).map(g.name)) : W.list(who.map(g.name))}</small></span>{children}</div> }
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

// If they're right there, you look up and talk to them. Your phone's got nothing to do with it, so it keeps quiet.
export const talking = ({ v, me, near, by, spread }, to) => !spread && (to === 'all' ? near : to === 'dead' ? v.people.some((p) => !p.alive && p.id !== me && by(p.id)) : by(to))
// You're dead, somebody else is too, and they aren't close enough to lean over to.
export const morgue = (g) => !talking(g, 'dead') && g.v.people.some((p) => !p.alive && !p.left && p.id !== g.me)

// Somebody who isn't in the room can't hear you, so there's a box to type in. Your own words. If they're right there, there's no box.
export function Write({ g, to, label, onSend }) {
  const [t, set] = useDraft('write' + to), [sent, setSent] = useState(false), me = g.v.people.find((p) => p.id === g.me)
  if (talking(g, to)) return null
  if (me?.tape) return <p class="tiny center">{W.notes.taped}</p>
  const send = async (e) => { e.preventDefault(); if (!t.trim()) return; const x = await (onSend ? onSend(t.trim()) : g.act({ t: 'note', to, text: t.trim() })); if (!x?.no) { set(''); setSent(true); setTimeout(() => setSent(false), 2500) } }
  const ph = label || (to === 'dead' ? W.notes.dead : to === 'all' ? W.notes.all : W.notes.to(g.name(to)))
  return <form class="own write" onSubmit={send}><input value={t} onInput={(e) => set(e.target.value)} maxLength={240} placeholder={sent ? W.notes.sent : ph} aria-label={ph} enterKeyHint="send" /><Btn k="ink" type="submit" disabled={!t.trim()}>{W.notes.send}</Btn></form>
}
