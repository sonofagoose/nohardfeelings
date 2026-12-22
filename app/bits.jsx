// Small parts every screen is made of.
import { useState, useEffect, useRef } from 'preact/hooks'
import { Magnet } from './art.jsx'
import { pull3 } from '../game/words.js'

export const useNow = (ms = 250) => { const [t, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i) }, [ms]); return t }
export const clockTime = (ms) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(ms)
export const dayTime = (ms) => { const d = new Date(ms), n = new Date(), same = d.toDateString() === n.toDateString(); return same ? clockTime(ms) : new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(ms) }
export const fullDay = (ms) => new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(ms)
const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

export function Clock({ due, offset = 0, hold }) {
  const left = Math.max(0, (due || 0) - useNow() - offset)
  if (!due) return null
  if (hold) return <span class="clock">On hold</span>
  if (left > 15 * 60e3) return <span class="clock">until {dayTime(due - offset)}</span>
  return <span class={'clock' + (left < 21e3 ? ' hurry' : '')} role="timer">{mmss(left)}</span>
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

const used = new Set()
// Three ready-made lines, three more if you hate those, or type your own.
export function Lines({ kind, front = '', onSend, placeholder = 'Or type your own' }) {
  const [three, set] = useState(() => pull3(kind, used)), [own, setOwn] = useState('')
  return (
    <div class="lines">
      {three.map((t) => <button type="button" class="bubble" key={t} onClick={() => { used.add(t); onSend(t, 1) }}>{front && <b>{front} </b>}{t}</button>)}
      <button type="button" class="more" onClick={() => { three.forEach((t) => used.add(t)); set(pull3(kind, used)) }}>Three more</button>
      <form class="own" onSubmit={(e) => { e.preventDefault(); if (own.trim() || front) onSend(own.trim(), 0) }}><input value={own} onInput={(e) => setOwn(e.target.value)} maxLength={240} placeholder={placeholder} aria-label={placeholder} enterKeyHint="send" /><Btn k="ink" type="submit" disabled={!own.trim() && !front} onClick={() => {}}>Send</Btn></form>
    </div>
  )
}
export const buzz = (p) => { try { navigator.vibrate?.(p) } catch {} }
