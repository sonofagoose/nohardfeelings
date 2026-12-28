// Everything on the phone that's there because some of the people are pretend: filling the empty seats before you start,
// the strip across the top once you have, and the list of what you've seen.
import { useState, useEffect } from 'preact/hooks'
import * as W from '../game/words.js'
import { Favor } from './art.jsx'
import { Btn, Sheet } from './bits.jsx'

const ENOUGH = 7 // that's how many it takes for nearly everything to come up in one game
export const fill = (v, act) => act({ t: 'pretend', n: Math.max(1, ENOUGH - v.people.filter((p) => !p.pretend).length) })

// Before it starts. If it's only you, this is where "Start" goes later on. Once there are some, you can have more of them, or fewer.
export function Fill({ v, act }) {
  const now = v.people.filter((p) => p.pretend).length, [n, set] = useState(now), go = (x) => { set(x); act({ t: 'pretend', n: x }) }
  useEffect(() => set(now), [now])
  if (!now) return v.people.length > 1 ? null : <Btn k="wide" onClick={() => fill(v, act)}>{W.pretend.start}<small>{W.pretend.startSub}</small></Btn>
  return <div class="fill"><div class="howmany"><span>{W.pretend.how}</span><Btn onClick={() => go(n - 1)} aria-label={W.pretend.fewer}>−</Btn><b>{n}</b><Btn onClick={() => go(n + 1)} disabled={v.people.length - now + n >= 24} aria-label={W.pretend.more}>+</Btn></div><p>{v.practice ? W.pretend.why(n) : W.pretend.go}</p></div>
}

// The strip. The room's on top and the phone's underneath, because that's where people look when they talk to each other.
// front: the phone you've got in front of you. By yourself, that can be anybody's.
export function Around({ mine, front, pick }) {
  const [st, set] = useState(null), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), v = st?.view, p = v?.practice
  useEffect(() => mine.sub(set), [mine])
  if (!v?.people.some((x) => x.pretend) || ['lobby', 'read'].includes(v.stage)) return null
  const me = v.you.id, over = v.stage === 'over', a = !over && st.aloud?.n === v.round?.n ? st.aloud : null, name = (id, cap) => (id === me ? (cap ? 'You' : 'you') : id === 'dead' ? 'the Afterparty' : v.people.find((x) => x.id === id)?.name)
  const seen = p && p.list.filter((k) => p.shown.includes(k)).length, all = p && seen === p.list.length
  const skip = async () => { if (front.showing) return front.showing(); setBusy(true); await mine.skip(); setBusy(false) }
  return <div class={'around' + (p ? '' : ' slim')}>
    {p && <nav class="peekbar" aria-label={W.pretend.whose}><button type="button" class="seen" onClick={() => setOpen(true)} aria-label={W.pretend.seen(seen, p.list.length)}>✓ {seen}/{p.list.length}</button>
      {[...v.people.filter((x) => x.id === me), ...v.people.filter((x) => x.pretend && !x.left)].map((x) => <button type="button" key={x.id} aria-pressed={x.id === (front.look ? front.guest : me)} onClick={(e) => { e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }); if (x.id !== (front.look ? front.guest : me)) pick(x.id === me ? null : x.id) }}>{x.id === me ? W.pretend.yours : x.name}</button>)}
      {!over && <button type="button" class="skip" disabled={busy} onClick={skip}>{W.pretend.skip}</button>}</nav>}
    <p class="heard" key={a?.at || 0} aria-live="polite">{a ? <span class={a.text.length > 74 ? 'long' : ''}><b>{W.pretend.says(name(a.by, true), a.to && name(a.to), a.dead)}</b> “{a.text}”</span>
      : <span class="who">{!p ? W.pretend.some : over ? W.pretend.seen(seen, p.list.length) + (all ? '' : ' ' + W.pretend.again) : W.pretend[v.pace === 'days' ? 'apart' : 'room']}</span>}</p>
    {open && p && <Seen v={v} seen={seen} wish={mine.wish} close={() => setOpen(false)} />}
  </div>
}

// Everything that can happen, and what's happened. Tap one and they'll try to make it happen.
function Seen({ v, seen, wish, close }) {
  const { list, shown, wish: asked } = v.practice, mine = v.people.find((p) => p.id === v.you.id).favor, own = mine && !mine.used && !mine.lost ? mine.k : null, favor = (k) => W.favor.name[k]
  const row = (k) => <li><button type="button" class={shown.includes(k) ? 'done' : ''} aria-pressed={asked === k} disabled={k === own} onClick={() => wish(k)}><i aria-hidden="true">{shown.includes(k) ? '✓' : ''}</i>{favor(k) && <Favor k={k} />}<span>{favor(k) || W.pretend.can[k]}{asked === k ? <small>{W.pretend.soon}</small> : k === own && <small>{W.pretend.own}</small>}</span></button></li>
  return <Sheet title={W.pretend.list} onClose={close} class="seenlist"><p>{W.pretend.seen(seen, list.length)} {seen < list.length && W.pretend.ask}</p><ul>{list.filter((k) => !favor(k)).map(row)}</ul>{list.some(favor) && <><h3>{W.pretend.favors}</h3><ul>{list.filter(favor).map(row)}</ul></>}</Sheet>
}
