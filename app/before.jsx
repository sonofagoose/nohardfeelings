// Before anybody's name comes out: the fridge, and somebody telling everybody the rules.
import { useState, useEffect, useMemo } from 'preact/hooks'
import qrcode from 'qrcode-generator'
import * as W from '../game/words.js'
import { Raccoon, Magnet } from './art.jsx'
import { Big, Btn, Letters, Spot, fullDay, tilts } from './bits.jsx'
import { prettyCode, linkCode } from '../game/codes.js'
import { knowsRules } from './net.js'
import { Fill } from './practice.jsx'
import { aboutHowLong, practiceTakes, suggestFinale, DAY } from '../game/clock.js'

export function Square({ text, class: c = '' }) {
  const d = useMemo(() => { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x + 2} ${y + 2}h1v1h-1z`; return { p, n: n + 4 } }, [text])
  return <svg class={'square ' + c} viewBox={`0 0 ${d.n} ${d.n}`} role="img" aria-label="Scan this to join the game" shape-rendering="crispEdges"><rect width={d.n} height={d.n} fill="#fff" /><path d={d.p} fill="#1b1426" /></svg>
}
// The square says it louder than the link does. Whoever pointed a camera at it is in the room,
// and whoever got sent the link might not be, so their phone asks.
export const linkTo = (code, sent) => `${location.origin}/${sent ? linkCode(code) : linkCode(code).toUpperCase()}`

export function Lobby({ v, act, me, site, open }) {
  const n = v.people.length, host = v.people.find((p) => p.host), iAm = v.you.host, link = linkTo(v.code, true), square = linkTo(v.code), some = v.people.some((p) => p.far)
  const when = v.apart && n > 8 ? v.finale || suggestFinale(v.tz, Date.now(), n) : null
  const send = async () => { try { if (navigator.share) await navigator.share({ title: W.TITLE, text: `Come play No Hard Feelings. The code is ${prettyCode(v.code)}.`, url: link }); else { await navigator.clipboard.writeText(link); open({ k: 'copied', link }) } } catch {} }
  const about = n === 1 ? W.lobby.alone : when ? W.lobby.days(n, fullDay(when)) : v.practice ? W.pretend.about(n, practiceTakes(n)) : n === 2 ? W.lobby.two : W.lobby.about(n, aboutHowLong(n, some))
  // the things hardly anybody needs are all in one place, and it's the same place they are once you're playing
  const more = <button type="button" class="more" onClick={() => open({ k: 'menu' })}>{W.lobby.more}</button>, tag = (p) => (p.pretend ? W.pretend.tag : p.far && !v.apart ? W.room.isnt : '')
  const fill = iAm && <Fill v={v} act={act} />
  return (
    <Spot k="fridge" top={iAm && !v.practice
      ? <><div class="letin"><Square text={square} class="huge" /><Big class="mid2">{W.lobby.go}</Big></div><p class="lead">{W.lobby.type(site)}</p><Letters text={prettyCode(v.code)} class="codeletters" /></>
      : <><Big>{v.practice ? W.pretend.big : W.lobby.inn}</Big><p class="lead">{v.practice ? W.pretend.go : W.lobby.waiting(host?.name || 'someone')}</p><div class="letin small"><Square text={square} /><div><p><b>{W.lobby.show}</b></p><Letters text={prettyCode(v.code)} class="codeletters two" /></div></div></>}
      foot={iAm ? <>
        <p class="about">{about}</p>
        {n === 1 ? fill : <Btn k="go wide" onClick={() => act({ t: 'go' })}>{W.lobby.start}{!v.practice && <small>{W.lobby.startSub}</small>}</Btn>}
        <div class="under"><button type="button" class="more" onClick={send}>{W.lobby.send}</button>{more}</div></>
        : <><p class="about">{about}</p><div class="under">{more}</div></>}>
      {v.practice && fill}
      <ul class="door">{v.people.map((p, i) => <li key={p.id} style={{ '--t': `${tilts[i % 6]}deg` }}><button type="button" class="stuck" onClick={() => (p.id === me ? open({ k: 'magnet' }) : iAm && open({ k: 'kick', id: p.id }))} aria-label={(p.id === me ? `${p.name}. ${W.lobby.magnet}` : p.name) + (tag(p) && `, ${tag(p)}`)}><Magnet m={p.magnet} /><span class="nm">{p.name}</span>{tag(p) && <small class="isnt">{tag(p)}</small>}</button></li>)}</ul>
      <p class="hint">{W.lobby.magnet}.</p>
      {!when && v.you.far && <p class="lead center">{W.room.far}</p>}
      {!v.practice && n > 1 && fill}
      {iAm && n >= 9 && <fieldset class="where"><legend>{W.lobby.where}</legend><Btn k={!v.apart ? 'ink' : ''} aria-pressed={!v.apart} onClick={() => act({ t: 'where', apart: false })}>{W.lobby.yes}</Btn><Btn k={v.apart ? 'ink' : ''} aria-pressed={v.apart} onClick={() => act({ t: 'where', apart: true })}>{W.lobby.no}</Btn>
        {when ? <><Btn k="small" onClick={() => act({ t: 'finale', at: when - DAY })}>{W.slow.sooner}</Btn><Btn k="small" onClick={() => act({ t: 'finale', at: when + DAY })}>{W.slow.later}</Btn></> : <small>{W.lobby.call}</small>}</fieldset>}
      {iAm && n === 2 && <Stake v={v} act={act} />}
      {!iAm && n === 2 && v.stake && <p class="lead center"><b>{W.lobby.stake} {v.stake}.</b></p>}
    </Spot>
  )
}
function Stake({ v, act }) {
  const [own, set] = useState('')
  return <fieldset class="stake"><legend>{W.lobby.stake}</legend><div class="opts">{W.lobby.stakes.map((s) => <Btn k={'small ' + (v.stake === s ? 'ink' : '')} aria-pressed={v.stake === s} onClick={() => act({ t: 'stake', text: s })}>{s}</Btn>)}<Btn k={'small ' + (!v.stake ? 'ink' : '')} aria-pressed={!v.stake} onClick={() => act({ t: 'stake', text: '' })}>{W.lobby.pride}</Btn></div>
    <form class="own" onSubmit={(e) => { e.preventDefault(); act({ t: 'stake', text: own }) }}><input value={own} maxLength={40} onInput={(e) => set(e.target.value)} placeholder="Or type your own" aria-label={W.lobby.stake} /><Btn type="submit" k="small" disabled={!own.trim()}>Set</Btn></form></fieldset>
}

// In one place, somebody tells everybody how it works, like at any other game night. Every other phone says who's got the rules.
export function Read({ v, me, name, act }) {
  const fresh = (v.fresh || []).filter((x) => x !== v.reader), [here, setHere] = useState(false)
  useEffect(() => { knowsRules(true) }, [])
  const lines = W.readingFor(v.people.length)
  if (v.you.far) return <Spot k="table" top={<><Big>{W.read.alone.big}</Big><p class="lead">{W.read.same(name(v.reader))}</p></>}><figure class="note loud">{lines.map((l) => <p>{l}</p>)}</figure></Spot>
  if (v.reader === me) return <Spot k="table reading" top={<><Big class="mid2">{v.practice ? W.read.alone.big : fresh.length ? W.read.fresh(fresh.map(name)) : W.read.big}</Big>{v.practice && <p class="lead">{W.read.pretend}</p>}</>} foot={<><Btn k="go wide" onClick={() => act({ t: 'read' })}>{W.read.done}</Btn>{!v.practice && <div class="under"><button type="button" class="more" onClick={() => act({ t: 'pass' })}>{W.read.pass}</button><button type="button" class="more" onClick={() => act({ t: 'read', trial: true })}>{W.trial.ask}</button></div>}</>}><figure class={'note loud' + (lines.length > 8 ? ' nine' : '')}>{lines.map((l) => <p>{l}</p>)}</figure></Spot>
  return <Spot k="table" top={<><Big>{W.read.got(name(v.reader))}</Big><p class="lead">{fresh.includes(me) ? W.read.foryou : fresh.length ? W.read.rerun(fresh.map(name)) : W.read.small}</p></>} foot={!here && <button type="button" class="more" onClick={() => setHere(true)}>{W.read.here}</button>}>{here ? <figure class={'note loud' + (lines.length > 8 ? ' nine' : '')}>{lines.map((l) => <p>{l}</p>)}</figure> : <div class="mid pop"><Raccoon mood="grin" /></div>}</Spot>
}
// Everybody somewhere else reads it to themselves.
export const Intro = ({ done, n = 0 }) => <Spot k="table" top={<Big>{W.read.alone.big}</Big>} foot={<Btn k="go wide" onClick={done}>{W.read.alone.ok}</Btn>}><figure class={'note loud' + (n >= 9 ? ' nine' : '')}>{W.readingFor(n).map((l) => <p>{l}</p>)}</figure></Spot>
