// The round: save one, the count, the Knife, the floor, and the raccoon.
import { useState, useEffect, useRef, useMemo } from 'preact/hooks'
import * as W from '../game/words.js'
import { GOT } from '../game/words.js'
import { Raccoon, Knife, Can, Magnet, Favor } from './art.jsx'
import { Big, Btn, Write, Slip, Spot, buzz, dayTime, mixed, morgue, talking, tilts, useLeft } from './bits.jsx'
import { play } from './sound.js'

const rest = (ids, me) => ids.filter((x) => x !== me)
// over days, or behind the rest of the day, things happen at a time and not in a minute
// what's been done to somebody this round, where everybody can see it: an oven mitt, duct tape
export const Worn = ({ v, id, person }) => <>{v.round.mitts?.includes(id) && <Favor k="mitt" class="worn" label="in an oven mitt" />}{person[id]?.tape && <Favor k="tape" class="worn" label="taped shut" />}</>
const when = ({ v, offset }) => (['days', 'slow'].includes(v.pace) && v.due ? dayTime(v.due, Date.now() + offset) : null)

// ---------- the wrong trash ----------
export function Wrong(g) {
  const { v, N, me, done } = g, up = v.round.up.includes(me)
  useEffect(() => { play('shake'); const t = setTimeout(done, 5200); return () => clearTimeout(t) }, [])
  return <Spot k="back" top={<><Big>{W.save.back.raccoon}</Big><p class="lead">{up ? W.save.back.up : `${W.row(v.round.up, N)} are in there.`}</p></>} foot={<Btn k="go wide" onClick={done}>Okay</Btn>}><div class="mid"><Can eyes class="shake" /></div></Spot>
}

// ---------- save one ----------
export function Save(g) {
  const { v, act, open, me, N, name, person, near, TapMe } = g
  const r = v.round, up = r.up.includes(me), others = rest(r.up, me), mine = v.mine.save, back = r.kind === 'back', dead = !v.you.alive, live = ['fast', 'finale'].includes(v.pace), tip = near && !up && !back && W.save.tips[r.n]
  const [edit, setEdit] = useState(false), [peek, setPeek] = useState(false), last = v.rounds[v.rounds.length - 2]
  // superglue: whoever you save, everybody sees, and it stays there
  const glued = Object.hasOwn(r.glued || {}, me), stuck = glued && !!mine, stuckOn = (id) => Object.keys(r.glued || {}).filter((x) => r.glued[x] === id)
  const wait = v.waiting || [], done = mine && (!edit || stuck), allIn = wait.length === 0, twice = v.people.filter((p) => p.extra > 0 && !p.left)
  const big = back ? (up ? W.save.back.up : W.save.back.big(others.map(name))) : up ? W.save.up.big : W.save.not.big(others.map(name))
  const small = back ? W.save.back.small + (dead || up ? '' : ' ' + W.save.back.dead) : up ? W.save.up.small(others.map(name)) : W.save.not.small
  // your name came out, so your phone pops, and everybody can hear whose it is
  useEffect(() => { if (up && !back) play('pop') }, [])
  return (
    <Spot k={back ? 'back' : up ? 'up' : dead ? 'trash' : 'table'} top={<>
      {r.lost?.map((x) => <p class="tiny">{person[x]?.died?.how === 'bye' ? W.after.bye(name(x)) : W.after.wander(name(x))}</p>)}
      {v.tonight && <p class="tiny"><b>{W.slow.tonight}</b></p>}
      {r.sigh && wait.length > 0 && <p class="tiny"><b>{W.save.sigh}</b></p>}
      {!back && r.pick && <p class="tiny">{r.pick === me ? W.save.up.picked : W.save.not.picked(name(r.pick))}</p>}
      {twice.length > 0 && <p class="tiny"><b>{twice.map((p) => W.save.twice(p.id === me ? null : p.name)).join(' ')}</b></p>}
      <Big>{big}</Big><p class="lead">{small}</p></>}
      foot={<>
        {done ? <div class="did"><div><b>{W.save.done}</b><button type="button" class="peek" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setPeek(true)} onKeyUp={() => setPeek(false)}>{peek ? W.save.saved(name(mine)) : W.save.peek}</button></div>{!stuck && <Btn k="small" onClick={() => setEdit(true)}>{W.save.change}</Btn>}</div>
          : <p class="tiny">{up ? W.save.up.one : (dead && !back ? W.save.dead + ' ' : '') + W.save.not.one}</p>}
        <p class="waiting">{allIn && dead && !mine ? W.save.nowait : allIn ? (up && live ? W.save.lastcall : W.save.waiting([])) : wait.includes(me) && wait.length === 1 ? W.save.onyou : done || !dead ? W.save.waiting(rest(wait, me).map(name)) : ''}</p>
        {glued && <p class="tiny"><b>{stuck ? W.save.glued : W.save.glue}</b></p>}
        {r.n === 1 && v.you.alive && person[me]?.favor && !person[me].favor.used && <p class="tiny"><b>{W.favor.top(W.favor.name[person[me].favor.k])}</b></p>}
      </>}>
      <div class="rows">{mixed(others, 'save' + v.game + r.n).map((id, i) => <div class="row" key={id}>
        {/* a name's a button: tap it to pass them a note. Saving them is the big green one. */}
        <button type="button" class="rowname" onClick={() => open({ k: 'talk', to: id })} aria-label={`${name(id)}. Pass a note.`}><Slip name={name(id)} tilt={tilts[i]} style={{ '--i': i, '--t': `${tilts[i]}deg` }} class="fly"><Worn v={v} id={id} person={person} /></Slip>
          {v.offers?.[id] && <p class="offer">“{W.deal.spare}”</p>}
          {stuckOn(id).length > 0 && <p class="stuck">{stuckOn(id).map((x) => <span key={x}><Magnet m={person[x]?.magnet} />{N(x, true)}</span>)}</p>}</button>
        <div class="acts">{!done && <Btn k="go" onClick={async () => { const x = await act({ t: 'save', who: id }); if (!x?.no) { setEdit(false); buzz(20) } }}>{W.save.save}<span class="sr"> {name(id)}</span></Btn>}</div></div>)}</div>
      {done && tip && <p class="lead center">{tip}</p>}
      {done && TapMe}
      {last?.words?.fact && <LastWords r={last} name={name} N={N} small />}
    </Spot>
  )
}
export const LastWords = ({ r, name, N, small, plain }) => <figure class={'note' + (small ? ' smallnote' : '')}>{!plain && <figcaption>{W.after.words(name(r.words.by))}</figcaption>}<blockquote>{W.fact(r.words, N)}</blockquote>{!plain && <b>{W.after.real}</b>}{r.words.reply && <p class="reply">{W.after.says(N(r.words.about, true) === 'You' ? 'You' : name(r.words.who)).replace('You says', 'You said')} “{r.words.reply}”</p>}</figure>

// ---------- the count ----------
// The saves land out loud, on the phones of the three people they're for. Whoever got the Knife, theirs rings.
export function Count(g) {
  const { v, name, N, me, done, person, near, rings } = g
  const r = v.round, t = v.truth?.find((x) => x.n === r.n), total = Object.values(r.tally).reduce((a, b) => a + b, 0), lead = r.lead || [], back = v.people.find((p) => p.back === r.n)?.id
  const order = useMemo(() => { const left = { ...r.tally }, on = Object.fromEntries(r.up.map((x) => [x, 0])), out = []; while (out.length < total) { const x = r.up.filter((u) => left[u] > 0).sort((a, b) => on[a] - on[b])[0]; left[x]--; on[x]++; out.push(x) } return out }, [])
  const real = useMemo(() => { const o = {}; if (t) for (const [w, x] of Object.entries(t.saves)) for (let i = 0; i < (r.twice?.[w] || 1); i++) (o[x] ||= []).push(w); return o }, [])
  const [n, set] = useState(0), all = n >= total + 2, gap = Math.max(110, Math.min(520, 2600 / Math.max(1, total)))
  useEffect(() => {
    if (n && n <= total) { const x = order[n - 1]; buzz(12); if (rings(x)) play('tick', order.slice(0, n).filter((y) => y === x).length - 1) }
    if (all && rings(...(back ? [back] : lead))) play(back ? 'back' : lead.length > 1 ? 'drop' : 'shing')
    const i = setTimeout(() => (all ? done() : set(n + 1)), n < total ? gap : all ? 2700 : 420); return () => clearTimeout(i)
  }, [n])
  const big = !all ? W.count.big : r.kind === 'back' ? (back === me ? 'You’re back from the dead.' : `${name(back)}’s back from the dead.`) : lead.length > 1 ? W.count.tie(W.row(lead, N, true)) : lead[0] === me ? W.count.you : W.count.most(name(lead[0]))
  const got = {}; for (const x of order.slice(0, n)) got[x] = (got[x] || 0) + 1
  const told = v.gotYou?.said.length, small = !all ? (told && r.kind !== 'back' ? W.count.told(told) : W.count.small) : t ? (near && !v.you.alive ? W.count.deadNear : W.count.dead) : lead.length > 1 && r.kind === 'back' ? W.count.coin(lead.map(name)) : lead[0] === me && lead.length === 1 && v.gotYou ? W.knife.said(told, v.gotYou.meant) : ''
  return <Spot k={r.kind === 'back' ? 'back' : !v.you.alive ? 'trash' : r.up.includes(me) ? 'up' : 'table'} top={<><Big>{big}</Big><p class="lead">{small}</p>{all && r.twice && <p class="lead">{W.count.twice(W.row(Object.keys(r.twice), N, true))}</p>}</>} foot={<Btn k="wide" disabled={!all} onClick={done}>Okay</Btn>}>
    <div class="counting">{r.up.map((id, i) => <Slip name={name(id)} you={id === me} tilt={tilts[i]} class={all && lead.includes(id) ? 'won' : all ? 'lost' : ''} magnets={Array.from({ length: got[id] || 0 }, (_, j) => <Magnet key={j} plain={!t} m={t && person[real[id]?.[j]]?.magnet} label={t ? name(real[id]?.[j]) : 'a save'} class="land" />)} />)}</div>
  </Spot>
}

// ---------- the Knife ----------
const Inbox = ({ mail, r, me, name, person, most = 3 }) => { const m = mail.filter((x) => x.n === r.n && x.to === me && !['got', 'deal', 'ask'].includes(x.k)).slice(-most); return m.length ? <ul class="inbox">{m.map((x) => <li key={x.i}><Magnet m={person[x.from]?.magnet} /><span><b>{name(x.from)}: </b>{x.text}</span></li>)}</ul> : null }
// Nobody can look somebody in the eye and watch a clock, so the last ten seconds tick, on the phone with the Knife, and then it rings.
function useEgg({ v, rings }, left) {
  const was = useRef(left)
  useEffect(() => { if (left !== was.current && rings(v.round.knife)) { if (!left) play('egg'); else if (left <= 10) play('tock', left) } was.current = left }, [left])
}
const Ten = ({ left }) => <span class="ten" role="timer" key={left}>{left > 59 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : left}</span>

export function Hold(g) {
  const { v, act, name, me, mail, person, hover, offset } = g
  const r = v.round, opts = v.risk, safe = opts.filter((x) => !v.can.includes(x)), box = useRef(), [cut, setCut] = useState(null), [ask, setAsk] = useState(null), back = r.kind === 'back', nobody = v.people.every((p) => p.alive), left = useLeft(v.opens, offset), wait = left > 0, at = when(g)
  const drag = useRef(null), blade = useRef(), over = useRef(null)
  const above = (id) => { if (over.current !== id) { over.current = id; hover(id) } }
  const doCut = (id) => { if (cut || wait || safe.includes(id)) return; setCut(id); setAsk(null); play('chop'); buzz([20, 30, 120]); setTimeout(async () => { const x = await act({ t: 'cut', who: id }); if (x?.no) setCut(null) }, 650) }
  const down = (e) => { if (wait) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, on: null }; blade.current.classList.add('held') }
  const move = (e) => {
    const d = drag.current; if (!d || cut) return
    blade.current.style.transform = `translate(${e.clientX - d.x}px, ${e.clientY - d.y}px) rotate(-8deg)`
    const b = blade.current.getBoundingClientRect(), tip = { x: b.left + b.width * 0.55, y: b.top + b.height * 0.16 }
    let on = null
    for (const el of box.current.querySelectorAll('[data-cut]')) {
      const q = el.getBoundingClientRect(); if (!(tip.x > q.left && tip.x < q.right && tip.y > q.top - 6 && tip.y < q.bottom + 6)) continue
      on = el.dataset.cut
      if (!d.on || d.on.id !== on) d.on = { id: on, x: tip.x, y: tip.y, w: q.width, h: q.height }
      else if (Math.abs(tip.x - d.on.x) > d.on.w * 0.45 || Math.abs(tip.y - d.on.y) > d.on.h * 0.6) { drag.current = null; blade.current.classList.remove('held'); return doCut(on) }
    }
    above(on); if (!on) d.on = null
  }
  const up = () => { drag.current = null; above(null); if (blade.current) { blade.current.style.transform = ''; blade.current.classList.remove('held') } }
  const yours = W.deal.yours(v.mine.deals || {}, name)
  useEgg(g, left)
  return (
    <Spot k="board" top={<><Big>{back ? W.knife.backBig : W.knife.big(v.can.map(name))}</Big>
      {safe.length > 0 && <p class="lead">{W.knife.mitt(safe.map(name))}</p>}
      {v.gotYou && !back && <p class="lead">{W.knife.said(v.gotYou.said.length, v.gotYou.meant)}</p>}
      {yours.length > 0 && <p class="lead">{yours.join(' ')}</p>}
      {at && <p class="lead">{W.slow.cutBy(at)}</p>}</>}
      foot={ask === 'hand' ? <div class="sure"><p>{W.knife.handWarn(name(me), nobody)}</p><Btn k="ink" onClick={() => act({ t: 'hand' })}>{W.knife.handYes}</Btn><Btn onClick={() => setAsk(null)}>{W.knife.no}</Btn></div>
        : ask ? <div class="sure"><p>{W.knife.sure(name(ask))}</p><Btn k="red" onClick={() => doCut(ask)}>{W.knife.cut(name(ask))}</Btn><Btn onClick={() => { setAsk(null); above(null) }}>{W.knife.no}</Btn></div>
          : <Btn k="wide quiet" disabled={wait} onClick={() => setAsk('hand')}>{W.knife.hand}</Btn>}>
      <Inbox mail={mail} r={r} me={me} name={name} person={person} most={v.pace === 'days' ? 3 : 1} />
      <div class={'chop n' + Math.min(4, opts.length)} ref={box}>
        {opts.map((id, i) => safe.includes(id) ? <div class="cutme safe" key={id}><Slip name={name(id)} tilt={tilts[i % 6]}><Worn v={v} id={id} person={person} /></Slip></div> : <button type="button" class={'cutme' + (cut === id ? ' cutting' : '')} disabled={wait} data-cut={id} key={id} onClick={() => { setAsk(id); above(id) }} aria-label={W.knife.cut(name(id))}><Slip name={name(id)} tilt={tilts[i % 6]}><Worn v={v} id={id} person={person} /></Slip><span class="half" aria-hidden="true"><Slip name={name(id)} tilt={tilts[i % 6]} /></span></button>)}
      </div>
      <div class="grip">{wait ? <p class="dragme beg"><Ten left={left} />{W.knife.let(W.BEG[v.pace])}</p> : <p class="dragme">{W.knife.ready} {opts.length > 4 ? W.knife.tapOne : W.knife.drag}</p>}
      {opts.length <= 4 && <div class={'blade' + (wait ? ' wait' : '')} ref={blade} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><Knife /></div>}</div>
    </Spot>
  )
}

export function Risk(g) {
  const { v, name, me, over, offset, person } = g
  const r = v.round, other = rest(v.risk, me), left = useLeft(v.opens, offset), h = name(r.knife), mine = over === me, told = v.offers?.[r.knife]
  // an oven mitt changes everything: it's on you, or it's on the other one
  const safeMe = !v.can.includes(me), bare = !safeMe && other.length === 1 && !v.can.includes(other[0])
  useEffect(() => { if (mine) buzz([40, 30, 40]) }, [mine])
  useEgg(g, left)
  return <Spot k={'risk' + (mine ? ' hot' : '')} top={<><Big>{mine ? W.risk.over : safeMe ? W.risk.mitt(h, W.list(v.can.map(name), 'or')) : bare ? W.risk.bare(h, name(other[0])) : W.risk.big(h, other.length === 1 ? other.map(name) : [])}</Big>
    <p class="lead">{safeMe ? W.risk.mittSmall : <>{left > 0 && left <= 125 ? <><Ten left={left} />{W.risk.ten(W.BEG[v.pace])}</> : over && !mine ? W.risk.overOther(name(over)) : W.risk.now(h)} {bare ? W.risk.bareSmall : ''} {told ? `${h} told you “${W.deal.spare}”` : ''}</>}</p></>}>
    <div class="hanging">{!safeMe && <div class="swing"><Knife /></div>}<Slip name={name(me)} you tilt={-2}><Worn v={v} id={me} person={person} /></Slip></div>
    <Write g={g} to={r.knife} />
    {v.gotYou && r.kind !== 'back' && <p class="lead center">{W.knife.said(v.gotYou.said.length, v.gotYou.meant)}</p>}
  </Spot>
}

export function Watch(g) {
  const { v, name, N, me, over, offset, open, person } = g
  const r = v.round, two = v.risk.length <= 3, left = useLeft(v.opens, offset), dead = !v.you.alive, told = v.offers?.[r.knife], h = name(r.knife), safe = v.risk.filter((x) => !v.can.includes(x))
  useEgg(g, left)
  return <Spot k={dead ? 'trash' : 'table'} top={<><Big>{W.watch.big(h, v.can.map(name))}</Big>
    <p class="lead">{safe.length > 0 && W.knife.mitt(safe.map(name)) + ' '}{left > 0 && left <= 125 ? <><Ten left={left} />{W.watch.ten(W.BEG[v.pace])}</> : over ? W.risk.overOther(name(over)) : dead ? W.watch.dead : W.watch.small} {told ? `${h} told you “${W.deal.spare}”` : ''}</p></>}
    foot={dead && <Btn k="wide quiet" onClick={() => open({ k: 'truth' })}>{W.end.all}</Btn>}>
    {two ? <div class="onboard">{v.risk.map((id, i) => <div class={'spotted' + (over === id ? ' hot' : '')}><Slip name={name(id)} tilt={tilts[i]}><Worn v={v} id={id} person={person} /></Slip>{over === id && <Knife class="over" />}</div>)}{!over && <Knife class="lying" />}</div> : over ? <div class="onboard"><div class="spotted hot"><Slip name={name(over)} tilt={-3} /><Knife class="over" /></div></div> : <div class="mid"><Knife class="lying" /></div>}
    <Write g={g} to={r.knife} />
    {dead && <TruthNow v={v} N={N} />}
  </Spot>
}
// for the dead: this round's lies, first
function TruthNow({ v, N }) {
  const t = v.truth?.[v.truth.length - 1]; if (!t) return null
  const f = Object.keys({ ...t.told, ...t.saves }).map((w) => ({ who: w, saved: t.saves[w] || null, broke: (t.told[w] || []).filter((x) => x !== t.saves[w]) })).filter((x) => x.broke.length)
  return <ul class="lies">{f.length ? f.slice(0, 6).map((x) => <li>{W.fact(x, N)}</li>) : <li>{W.dead.honest}</li>}</ul>
}

// ---------- the Knife on the floor ----------
const Rules = ({ rows }) => <dl class="rules">{rows.map(([a, b]) => <div><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
export function Floor(g) {
  const { v, act, name, N, me, offset, mail, person } = g
  const r = v.round, t = r.tie, last = r.kind === 'last', duel = r.kind === 'duel', in_ = t.who.includes(me), others = rest(t.who, me), three = t.who.length === 3, nobody = v.people.every((p) => p.alive), dead = !v.you.alive, seat = v.people.findIndex((p) => p.id === me)
  const wait = useLeft(v.opens, offset), lie = last && dead
  const rows = W.floor.rules({ kind: r.kind, you: in_, three, third: t.third === me ? 'you' : t.third && name(t.third), nobody })
  const big = duel ? W.floor.duel : t.dropped ? (in_ ? W.floor.dropYou(name(t.dropped), name(others[0])) : t.dropped === me ? W.floor.dropMe(W.list(t.who.map(name))) : W.floor.drop(name(t.dropped), W.list(t.who.map(name)))) : in_ ? (last ? W.floor.lastYou(name(others[0])) : W.floor.tieYou(others.map(name))) : lie ? W.floor.dead : last ? W.floor.last(t.who.map(name)) : W.floor.tie(t.who.map(name))
  const who = in_ ? others[seat % others.length] : t.who[seat % t.who.length], card = in_ && !v.mine.tap && !talking(g, who)
  return (
    <Spot k={lie ? 'trash floorish' : 'floor'} top={<><Big>{big}</Big>{lie ? <p class="lead">{W.floor.deadWhy(v.people.filter((p) => !p.alive).length)}</p> : <Rules rows={rows} />}{duel && <><p class="lead">{W.floor.first(v.stake)}</p><Score v={v} N={N} /></>}</>}
      foot={in_ ? (v.mine.tap ? <p class="waiting big2">{W.floor.done} {W.floor.waiting(others.map(name))}</p> : <>
        <p class="tiny">{W.floor.talk} {W.floor.noTap}</p>
        <div class="pair">{mixed(['grab', 'leave'], 'tap' + v.game + r.n).map((x) => <Btn k="ink" key={x} disabled={wait > 0} onClick={() => act({ t: 'tap', v: x })}>{W.floor[x]}</Btn>)}</div>
        {wait > 0 && <p class="waiting">{W.floor.wait}. 0:{String(wait).padStart(2, '0')}</p>}</>)
        : t.third === me && <p class="tiny">{W.floor.third}</p>}>
      <div class={'tiles' + (card ? ' tight' : ' short')}><div class="lino" /><Slip name={name(t.who[0])} you={t.who[0] === me} tilt={-5} class="left" /><Knife class="onfloor" /><Slip name={name(t.who[1])} you={t.who[1] === me} tilt={4} class="right" />{three && <Slip name={name(t.who[2])} you={t.who[2] === me} tilt={-2} class="mid3" />}</div>
      <div class="under2">
        {(!in_ || !v.mine.tap) && <Write g={g} to={who} />}
        {lie && <ul class="lies">{t.who.map((id) => <li>{W.floor.record(name(id), v.liars?.[id]?.said || 0, v.liars?.[id]?.meant || 0)}</li>)}</ul>}
        {in_ && !duel && <Inbox mail={mail} r={r} me={me} name={name} person={person} />}</div>
    </Spot>
  )
}
export const Score = ({ v, N }) => <p class="score">{Object.entries(v.duel.score).map(([id, n]) => <span><b>{n}</b> {id === 'raccoon' ? 'Raccoon' : N(id, true)}</span>)}</p>
export function tieLine(r, me, name) { const t = r.tie, g = t.who.filter((x) => t.taps[x] === 'grab'), l = t.who.filter((x) => t.taps[x] !== 'grab'), n = (x) => (x === me ? 'You' : name(x)), you = t.who.includes(me); return t.who.length === 3 && g.length !== 1 ? W.floor.result.three(g.map(n)) : g.length === 1 ? W.floor.result.one(n(g[0]), l.map((x) => (x === me ? 'you' : name(x)))).replace(/\. (.)/g, (_, c) => '. ' + c.toUpperCase()) : g.length ? (you ? W.floor.result.allYou : W.floor.result.all) : you ? W.floor.result.bothYou : W.floor.result.both }
export function FloorShow({ v, name, me, done, rings }) {
  const r = v.round, t = r.tie, last = r.kind === 'last', [on, set] = useState(false), it = t.who.find((x) => t.taps[x] === 'grab'), shown = t.how === 'one'
  useEffect(() => { const a = setTimeout(() => { set(true); buzz([30, 40, 90]); if (!last && shown && rings(it)) play('shing') }, 1500), b = setTimeout(done, last ? 5200 : 4600); return () => { clearTimeout(a); clearTimeout(b) } }, [])
  const what = last ? '' : shown ? `${it === me ? 'You get' : name(it) + ' gets'} the Knife.` : t.how === 'both' ? `${t.who.includes(me) ? 'You’re' : 'They’re'} both safe. ${t.third === me ? 'You’re' : name(t.third) + '’s'} cut.` : 'The raccoon’s got it now.'
  return <Spot k="floor" top={<><Big>{on ? tieLine(r, me, name) : 'Hands up.'}</Big><p class="lead">{on ? what : 'Three. Two. One.'}</p></>} foot={<Btn k="wide" disabled={!on} onClick={done}>Okay</Btn>}>
    <div class="tiles"><div class="lino" />{t.who.map((id, i) => <Slip name={name(id)} you={id === me} tilt={[-5, 4, -2][i]} class={['left', 'right', 'mid3'][i]}>{on && <span class={'tag ' + t.taps[id]}>{t.taps[id] === 'grab' ? 'grabbed it' : 'left it'}</span>}</Slip>)}<Knife class="onfloor" /></div></Spot>
}
export function Point({ v, act, name, N, me }) {
  const r = v.round, ok = v.ready?.includes(me)
  return <Spot k="floor" top={<><Big>{tieLine(r, me, name)}</Big><p class="lead">{r.tie.how === 'one' ? 'One point.' : r.tie.how === 'both' ? 'A point each. Sweet. Suspicious.' : 'The raccoon gets a point. He’s not even trying.'}</p><Score v={v} N={N} /></>} foot={<Btn k="go wide" disabled={ok} onClick={() => act({ t: 'next' })}>{ok ? 'Waiting on ' + name(r.up.find((x) => x !== me)) : 'Go again'}</Btn>}><div class="mid"><Raccoon mood={r.tie.how === 'raccoon' ? 'grin' : 'oops'} /></div></Spot>
}

// ---------- the raccoon has the Knife ----------
export function Boss(g) {
  const { v, act, name, me, open } = g
  const r = v.round, dead = !v.you.alive, why = r.handed ? W.raccoon.why.handed(name(r.handed)) : r.unused ? W.raccoon.why.unused(name(r.unused)) : r.tie?.who.length === 3 ? W.raccoon.why.three(Object.values(r.tie.taps || {}).filter((x) => x === 'grab').length) : W.raccoon.why.tie, n = {}, seat = v.people.findIndex((p) => p.id === me)
  useEffect(() => { if (dead) play('chitter') }, [])
  if (dead) for (const x of Object.values(v.orders || {})) n[x] = (n[x] || 0) + 1
  const up = v.can.includes(me), others = rest(v.can, me)
  if (dead) return <Spot k="trash" top={<><Big>{W.raccoon.dead}</Big><p class="lead">{why} {W.raccoon.deadSmall}</p></>} foot={morgue(g) && <Btn k="wide" onClick={() => open({ k: 'talk', to: 'dead' })}>Talk to the dead</Btn>}>
    <div class="bossrow"><Raccoon mood="boss" vest paws={false} /><Knife class="his" /></div>
    <div class="picks">{mixed(v.can, 'boss' + v.game + r.n).map((id) => <Btn k={v.mine.order === id ? 'red' : ''} aria-pressed={v.mine.order === id} onClick={() => act({ t: 'order', who: id })}>{name(id)}{n[id] ? <b class="dot">{n[id]}</b> : null}</Btn>)}</div></Spot>
  return <Spot k={up ? 'risk' : 'table'} top={<><Big>{up ? (v.can.length > 3 ? W.raccoon.youAll : W.raccoon.you(others.map(name))) : W.raccoon.living}</Big><p class="lead">{why} {up ? W.raccoon.youSmall : W.raccoon.livingSmall(v.can.map(name))}</p></>}>
    <div class="bossrow"><Raccoon mood="boss" paws={false} /><Knife class="his" /></div>
    <Write g={g} to="dead" /></Spot>
}
