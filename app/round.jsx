// The round: sealed votes, the Flip, the count, the Knife, the floor, and the raccoon.
import { useState, useEffect, useRef, useMemo } from 'preact/hooks'
import * as W from '../game/words.js'
import { Raccoon, Knife, Can, Magnet, Favor, ReceiptIcon } from './art.jsx'
import { Big, Btn, Cloth, SideCard, Write, Slip, Spot, buzz, dayTime, mixed, morgue, talking, tilts, useLeft } from './bits.jsx'
import { play } from './sound.js'

const rest = (ids, me) => ids.filter((x) => x !== me)
// what's been done to somebody this round, where everybody can see it: an oven mitt, duct tape
export const Worn = ({ v, id, person }) => <>{v.round.mitts?.includes(id) && <Favor k="mitt" class="worn" label="wearing an oven mitt" />}{person[id]?.tape && <Favor k="tape" class="worn" label="has duct tape on" />}</>
const when = ({ v, offset }) => (['days', 'slow'].includes(v.pace) && v.due ? dayTime(v.due, Date.now() + offset) : null)

// ---------- the wrong trash ----------
export function Wrong(g) {
  const { v, N, me, done } = g, up = v.round.up.includes(me)
  useEffect(() => { play('shake'); const t = setTimeout(done, 5200); return () => clearTimeout(t) }, [])
  return <Spot k="back" top={<><Big>{W.save.back.raccoon}</Big><p class="lead">{up ? W.save.back.up : W.save.back.in(W.row(v.round.up, N))}</p></>} foot={<Btn k="go wide" onClick={done}>Okay</Btn>}><div class="mid"><Can eyes class="shake" /></div></Spot>
}

// ---------- THE FLIP ----------
export function FlipShow(g) {
  const { v, done } = g, dead = !v.you.alive
  useEffect(() => { play('shake'); const a = setTimeout(() => play('chitter'), 450); buzz([80, 50, 140]); const b = setTimeout(done, 5400); return () => { clearTimeout(a); clearTimeout(b) } }, [])
  return (
    <Spot k="flip" top={<><Big class="fliphead">{W.flip.big}</Big><p class="lead">{W.flip.sub}</p><p class="lead">{dead ? W.flip.dead : W.flip.living}</p></>} foot={<Btn k="go wide" onClick={done}>{W.flip.ok}</Btn>}>
      <div class="mid pop"><Raccoon mood="flip" afterparty={dead} /></div>
    </Spot>
  )
}

// ---------- sealed vote: trust with the Knife ----------
// Subtle footer summary (no hold-to-peek); the chosen row itself stays softly highlighted on your phone.
function PickedBar({ mine, stuck, name, change, words = W.save }) {
  return <div class="did"><div><b>{words.done}</b><span class="picked-summary">{words.saved(name(mine))}</span></div>{!stuck && <Btn k="small" onClick={change}>{W.save.change}</Btn>}</div>
}

export function Save(g) {
  const { v, act, open, me, name, person, near, TapMe, ours } = g
  const r = v.round, S = r.kind === 'sides', up = !S && r.up.includes(me), back = r.kind === 'back', dead = !v.you.alive
  const canVote = back ? true : r.flipped ? dead : !dead && (!r.side || v.you.side === r.side)
  const others = canVote ? r.up.filter((x) => !ours(x)) : r.up
  const mine = v.mine.save, live = ['fast', 'finale'].includes(v.pace), tip = canVote && near && !up && !back && !S && !r.side && !dead && W.save.tips[r.n]
  const outer = r.side ? v.rounds.find((x) => x.n === r.outer) : null, news = v.feed.filter((e) => e.n === r.n - 1 && ['moved', 'push'].includes(e.k))
  const [edit, setEdit] = useState(false)
  const glued = W.has(r.glued, me), stuck = glued && !!mine, stuckOn = (id) => Object.keys(r.glued || {}).filter((x) => r.glued[x] === id)
  const wait = v.waiting || [], done = canVote && mine && (!edit || stuck), allIn = wait.length === 0, twice = v.people.filter((p) => p.extra > 0 && !p.left)
  const deadCount = v.people.filter((p) => !p.alive && !p.left).length, toFlip = Math.max(1, (v.flipPoint || 0) - deadCount)
  const waitLine = (ids) => (r.flipped ? W.save.waitingDead(ids) : W.save.waiting(ids))

  // Headlines & subcopy split cleanly across: Pre-Flip Afterparty, Post-Flip Living, Post-Flip Afterparty, and Normal/Back/Sides voters.
  const rule = r.n <= 2 || (S && r.n <= 3)
  let big, small
  if (!canVote && dead) {
    big = W.save.deadWait.big
    small = (v.flipPoint > 0 && !v.flipped ? W.save.deadWait.small(toFlip) + ' ' : '') + W.save.deadWait.tip
  } else if (!canVote && !dead) {
    big = up ? W.save.livingFlipped.upBig : W.save.livingFlipped.big
    small = W.save.livingFlipped.small
  } else if (r.flipped && dead && !S) {
    big = W.save.deadVote.big
    small = W.save.deadVote.small
  } else {
    big = S ? W.sides.save.big : back ? (up ? W.save.back.up : W.save.back.big) : up ? W.save.up.big : W.save.not.big
    small = S ? W.sides.save.small : back ? W.save.back.small + (dead || up ? '' : ' ' + W.save.back.dead) : up ? W.save.up.small(others.map(name), rule) : rule ? W.save.not.small : ''
  }

  const notices = [
    r.sigh && wait.length > 0 && W.save.sigh,
    ...news.map((e) => (e.k === 'push' ? W.sides.pushed : e.who === me ? W.sides.movedYou(name(e.to)) : W.sides.moved(name(e.who), name(e.from), name(e.to)))),
    outer && (dead ? W.sides.cut.theirs(outer.by && name(outer.by), name(r.side)) : W.sides.cut.mine(outer.how === 'knife' ? name(outer.by) : null)),
    twice.length > 0 && twice.map((p) => W.save.twice(p.id === me ? null : p.name)).join(' '),
    ...(r.lost || []).map((x) => (person[x]?.died?.how === 'bye' ? W.after.bye(name(x)) : W.after.wander(name(x)))),
    v.tonight && W.slow.tonight,
    !back && r.pick && (r.pick === me ? W.save.up.picked : W.save.not.picked(name(r.pick))),
  ].filter(Boolean)

  useEffect(() => { if (up && !back) play('pop') }, [])
  return (
    <Spot k={back ? 'back' : up ? 'up' : dead ? 'trash' : 'table'} top={<>
      {notices.slice(0, 2).map((x) => <p class="tiny"><b>{x}</b></p>)}
      <Big>{big}</Big>{small && <p class="lead">{small}</p>}</>}
      foot={<>
        {canVote ? (done ? <PickedBar mine={mine} stuck={stuck} name={name} change={() => setEdit(true)} />
          : <p class="tiny">{S ? (dead ? W.save.dead + ' ' : '') + W.sides.save.one : up ? W.save.up.one : dead && back ? W.save.dead : W.save.not.one}</p>)
          : dead && <Btn k={'wide' + (v.you.canLeak ? ' red' : ' quiet')} onClick={() => open({ k: 'truth' })}><ReceiptIcon class="inline" /> {W.receipt.btn(v.you.canLeak)}</Btn>}
        <p class="waiting">{allIn && canVote && !mine ? W.save.nowait : allIn ? (up && live ? W.save.lastcall : waitLine([])) : canVote && wait.includes(me) && wait.length === 1 ? W.save.onyou : waitLine(rest(wait, me).map(name))}</p>
        {glued && <p class="tiny"><b>{stuck ? W.save.glued : W.save.glue}</b></p>}
        {r.n === 1 && v.you.alive && person[me]?.favor && !person[me].favor.used && <p class="tiny"><b>{W.favor.top(W.favor.name[person[me].favor.k])}</b></p>}
      </>}>
      <div class={'rows' + (S ? ' siderows' : '') + (!canVote ? ' theirs' : '')}>{mixed(others, 'save' + v.game + r.n).map((id, i) => {
        const isPicked = mine === id
        return <div class={'row' + (isPicked ? ' picked' : '')} key={id}>
          <button type="button" class="rowname" onClick={() => open(S ? { k: 'people' } : id === me ? { k: 'people' } : { k: 'talk', to: id })} aria-label={S ? `${name(id)}. Open notes.` : `${name(id)}. Open Rap Sheet.`}>
            {S ? <SideCard g={g} id={id}><Worn v={v} id={id} person={person} /></SideCard> : <Slip name={name(id)} you={id === me} tilt={tilts[i]} style={{ '--i': i, '--t': `${tilts[i]}deg` }} class="fly"><Worn v={v} id={id} person={person} />{isPicked && <span class="picked-pill">{W.save.picked}</span>}</Slip>}
            {S && isPicked && <span class="picked-pill sidepill">{W.save.picked}</span>}
            {(S ? Object.keys(v.offers || {}).some((x) => person[x]?.alive && person[x].side === id) : v.offers?.[id]) && <p class="offer">“{W.deal.spare}”</p>}
            {stuckOn(id).length > 0 && <p class="gluedto">{stuckOn(id).map((x) => <span key={x}><Magnet m={person[x]?.magnet} />{W.save.stuck(x === me ? null : name(x))}</span>)}</p>}
          </button>
          {canVote && <div class="acts">{!done && <Btn k={'go' + (isPicked ? ' chosen' : '')} onClick={async () => { const x = await act({ t: 'save', who: id }); if (!x?.no) { setEdit(false); buzz(20) } }}>{W.save.save}<span class="sr"> {name(id)}</span></Btn>}</div>}
        </div>
      })}
        {S && !dead && <div class="ownside"><button type="button" class="rowname" onClick={() => open({ k: 'people' })}><SideCard g={g} id={v.you.side} mine><Worn v={v} id={v.you.side} person={person} /></SideCard></button><p class="tiny">{W.sides.save.own}</p></div>}</div>
      {done && tip && !stuck && <p class="lead center">{tip}</p>}
      {done && TapMe}
    </Spot>
  )
}

// ---------- the last two ----------
export function Last(g) {
  const { v, act, open, me, name, person } = g, r = v.round, past = v.past || {}, mine = v.mine.save, [edit, setEdit] = useState(false)
  const jury = v.people.filter((p) => !p.alive && !p.left), wait = v.waiting || [], glued = W.has(r.glued, me), stuck = glued && !!mine, done = mine && (!edit || stuck), stuckOn = (id) => Object.keys(r.glued || {}).filter((x) => r.glued[x] === id), twice = jury.filter((p) => p.extra > 0)
  const extra = twice.length > 0 && <p class="tiny"><b>{twice.map((p) => W.save.twice(p.id === me ? null : p.name)).join(' ')}</b></p>
  useEffect(() => { if (v.you.alive) play('pop') }, [])
  if (v.you.alive) return <Spot k="up" top={<>{extra}<Big>{W.save.last.you(name(r.up.find((x) => x !== me)))}</Big><p class="lead">{W.save.last.cut(jury.filter((p) => past[p.id]?.cut === 'knife').map((p) => p.name))}</p></>}
    foot={<><p class="tiny">{W.save.last.one}</p><p class="waiting">{W.save.last.wait(wait.map(name))}</p></>}>
    <ul class="jury">{jury.map((p) => <li key={p.id}><button type="button" onClick={() => open({ k: 'talk', to: p.id })} aria-label={`${p.name}. Open Rap Sheet.`}><Magnet m={p.magnet} /><span><b>{p.name}{person[p.id].tape && <Favor k="tape" class="inline" label="has duct tape on" />}</b><small>{W.save.last.did(past[p.id] || {})}</small></span></button></li>)}</ul>
    <Write g={g} to="dead" />
  </Spot>
  return <Spot k="trash" top={<>{extra}<Big>{W.save.last.big(r.up.map(name))}</Big><p class="lead">{W.save.last.small}{jury.length === 1 ? ' ' + W.save.last.alone : ''}</p></>}
    foot={<>
      {done ? <PickedBar mine={mine} stuck={stuck} name={name} change={() => setEdit(true)} words={W.save.last} /> : jury.length > 1 && <p class="tiny">{W.save.last.tie}</p>}
      <p class="waiting">{wait.length === 1 && wait[0] === me ? W.save.onyou : W.save.waitingDead(rest(wait, me).map(name))}</p>
      {glued && <p class="tiny"><b>{stuck ? W.save.glued : W.save.glue}</b></p>}</>}>
    <div class="rows lastrows">{mixed(r.up, 'last' + v.game + r.n).map((id, i) => {
      const isPicked = mine === id
      return <div class={'row' + (isPicked ? ' picked' : '')} key={id}>
        <button type="button" class="rowname" onClick={() => open({ k: 'talk', to: id })} aria-label={`${name(id)}. Open Rap Sheet.`}><Slip name={name(id)} tilt={tilts[i]} style={{ '--i': i, '--t': `${tilts[i]}deg` }} class="fly"><Worn v={v} id={id} person={person} />{isPicked && <span class="picked-pill">{W.save.picked}</span>}</Slip>
          <span class="deeds">{W.save.last.toYou(past[id] || {})}</span>
          {stuckOn(id).length > 0 && <p class="gluedto">{stuckOn(id).map((x) => <span key={x}><Magnet m={person[x]?.magnet} />{W.save.stuck(x === me ? null : name(x))}</span>)}</p>}</button>
        <div class="acts">{!done && <Btn k="go" onClick={async () => { const x = await act({ t: 'save', who: id }); if (!x?.no) { setEdit(false); buzz(20) } }}>{W.save.last.save}<span class="sr"> for {name(id)}</span></Btn>}</div></div>
    })}</div>
    {done && jury.length > 1 && <p class="lead center">{W.save.last.tie}</p>}
  </Spot>
}

// Somebody else's side got cut, and now they have to cut one of their own. You don't get a say. You do get to watch, pass notes and do favors.
export function Outside(g) {
  const { v, open, name, person } = g, r = v.round, o = v.rounds.find((x) => x.n === r.outer), n = (v.waiting || []).length
  return <Spot k="table" top={<>{o && <p class="tiny"><b>{W.sides.cut.theirs(o.how === 'knife' ? name(o.by) : null, name(r.side))}</b></p>}<Big>{W.sides.inner.big(name(r.side))}</Big><p class="lead">{W.sides.inner.small(r.up.map(name), name(r.side), r.flipped)}</p></>}
    foot={<><p class="tiny">{W.sides.inner.one}</p><p class="waiting">{W.sides.inner.waiting(n)}</p></>}>
    <div class="rows theirs">{r.up.map((id, i) => <div class="row" key={id}><button type="button" class="rowname" onClick={() => open({ k: 'talk', to: id })} aria-label={`${name(id)}. Open Rap Sheet.`}><Slip name={name(id)} tilt={tilts[i]}><Worn v={v} id={id} person={person} /></Slip></button><Cloth t={r.side} class="tag" /></div>)}</div>
  </Spot>
}

// The raccoon picked sides. Your phone's your flag: same pattern, same side.
export function Deal(g) {
  const { v, name, me, done } = g, my = v.you.alive ? v.you.side : null, n = v.people.filter((p) => p.alive).length, mates = my ? g.on(my).filter((x) => x !== me).map(name) : []
  useEffect(() => { play('shake'); buzz([40, 40, 120]) }, [])
  return <Spot k={my ? 'table flag' : 'trash'} top={<><Big>{W.sides.deal.big(n)}</Big><p class="lead">{my ? W.sides.deal.you(name(my), mates) : W.sides.deal.dead}</p></>} foot={<><p class="tiny">{W.sides.deal.small}</p><Btn k="go wide" onClick={done}>{W.sides.deal.ok}</Btn></>}>
    {my && <div class={'flag cloth ' + my}><b>{name(my)}</b><small>{W.sides.deal.same}</small></div>}
    <div class="sidelist">{v.round.up.filter((id) => id !== my).map((id) => <SideCard g={g} id={id} key={id} />)}</div>
  </Spot>
}

// One side just cut another, or the floor or the raccoon did it for them. The Knife goes inside.
export function SideCut(g) {
  const { v, round: o, name, done, rings, ours } = g, mine = ours(o.cut), dead = !v.you.alive
  useEffect(() => { if (rings(o.cut)) play('chop'); if (mine) buzz([80, 60, 200]); const t = setTimeout(done, 5600); return () => clearTimeout(t) }, [])
  const big = o.how === 'knife' ? W.sides.cut.knife(name(o.by), name(o.cut)) : o.how === 'floor' ? W.sides.cut.floor(name(o.cut), o.tie.who.some(ours)) : W.sides.cut.raccoon(name(o.cut), o.chance)
  const split = o.how === 'knife' && o.chopped ? W.sides.cut.split(o.chopped, g.on(o.by).length) : ''
  return <Spot k={mine ? 'risk' : dead ? 'trash' : 'table'} top={<><Big>{big}</Big><p class="lead">{split} {mine ? W.sides.cut.you : W.sides.cut.then(name(o.cut))}</p></>} foot={<Btn k="wide" onClick={done}>Okay</Btn>}>
    <div class="hanging"><div class="swing"><Knife /></div><SideCard g={g} id={o.cut} mine={mine} big /></div>
  </Spot>
}

// ---------- the count ----------
export function Count(g) {
  const { v, name, N, me, done, person, near, rings, ours } = g
  const r = v.round, S = r.kind === 'sides', t = v.truth?.find((x) => x.n === r.n), total = Object.values(r.tally).reduce((a, b) => a + b, 0), lead = r.lead || [], back = v.people.find((p) => p.back === r.n)?.id
  const order = useMemo(() => { const left = { ...r.tally }, on = Object.fromEntries(r.up.map((x) => [x, 0])), out = []; while (out.length < total) { const x = r.up.filter((u) => left[u] > 0).sort((a, b) => on[a] - on[b])[0]; left[x]--; on[x]++; out.push(x) } return out }, [])
  const real = useMemo(() => { const o = {}; if (t) for (const [w, x] of Object.entries(t.saves)) for (let i = 0; i < (r.twice?.[w] || 1); i++) (o[x] ||= []).push(w); return o }, [])
  const final = r.kind === 'last', named = final && v.stage === 'over'
  const [n, set] = useState(0), all = n >= total + 2, gap = named ? Math.max(650, Math.min(1500, 9000 / Math.max(1, total))) : Math.max(110, Math.min(520, 2600 / Math.max(1, total)))
  useEffect(() => {
    if (n && n <= total) { const x = order[n - 1]; buzz(12); if (rings(x)) play('tick', order.slice(0, n).filter((y) => y === x).length - 1) }
    if (all && !named && rings(...(back ? [back] : lead))) play(back ? 'back' : lead.length > 1 ? 'drop' : 'shing')
    const i = setTimeout(() => (all ? done() : set(n + 1)), n < total || (named && n === total) ? gap : all ? 2700 : 420); return () => clearTimeout(i)
  }, [n])
  const k = Math.min(n, total), at = order[k - 1], by = named && k && !all ? real[at]?.[order.slice(0, k).filter((y) => y === at).length - 1] : null
  const big = by ? W.count.each(N(by, true), N(at)) : !all ? (final ? W.count.votes : W.count.big) : named ? (lead[0] === me ? W.count.winsYou : W.count.wins(name(lead[0]))) : r.kind === 'back' ? W.count.back(back === me ? null : name(back)) : lead.length > 1 ? (S && lead.some(ours) && lead.length === 2 ? W.sides.count.tieYou(lead.filter((x) => !ours(x)).map(name)) : W.count.tie(W.row(lead, N, true))) : ours(lead[0]) ? (S ? W.sides.count.you : W.count.you) : W.count.most(name(lead[0]))
  const got = {}; for (const x of order.slice(0, n)) got[x] = (got[x] || 0) + 1
  const told = v.gotYou?.said.length, saidLine = ours(lead[0]) && lead.length === 1 && v.gotYou ? W.knife.said(told, v.gotYou.meant) : ''
  const small = named ? (all ? '' : W.count.open) : !all ? (told && r.kind !== 'back' ? W.count.told(told) : final ? '' : W.count.small) : t ? (near && !v.you.alive ? W.count.deadNear : W.count.dead) : lead.length > 1 && r.kind === 'back' ? W.count.coin(lead.map(name)) : saidLine
  return <Spot k={r.kind === 'back' ? 'back' : !v.you.alive ? 'trash' : r.up.includes(me) ? 'up' : 'table'} top={<><Big>{big}</Big>{small && <p class="lead">{small}</p>}{all && r.twice && <p class="lead">{W.count.twice(W.row(Object.keys(r.twice), N, true), Object.keys(r.twice).length, final)}</p>}</>} foot={<Btn k="wide" disabled={!all} onClick={done}>Okay</Btn>}>
    <div class="counting">{r.up.map((id, i) => <Slip name={name(id)} you={ours(id)} tilt={tilts[i]} class={(S ? 'ofside ' : '') + (all && lead.includes(id) ? 'won' : all ? 'lost' : '')} magnets={Array.from({ length: got[id] || 0 }, (_, j) => <Magnet key={j} plain={!t} m={t && person[real[id]?.[j]]?.magnet} label={t ? name(real[id]?.[j]) : 'a vote'} class="land" />)}>{S && <Cloth t={id} class="corner" />}</Slip>)}</div>
  </Spot>
}

// ---------- the Knife ----------
const Inbox = ({ mail, r, me, name, person, most = 3 }) => { const m = mail.filter((x) => x.n === r.n && x.to === me && !['got', 'deal', 'ask'].includes(x.k)).slice(-most); return m.length ? <ul class="inbox">{m.map((x) => <li key={x.i}><Magnet m={person[x.from]?.magnet} /><span><b>{name(x.from)}: </b>{x.text}</span></li>)}</ul> : null }
// Last ten seconds of begging tick on the Knife phone; muted while Pantry is active so timers never tangle.
function useEgg({ v, rings }, left, muted = false) {
  const was = useRef(left)
  useEffect(() => {
    if (muted) { was.current = left; return }
    if (left !== was.current && rings(v.round.knife)) { if (!left) play('egg'); else if (left <= 10) play('tock', left) }
    was.current = left
  }, [left, muted])
}
const Ten = ({ left }) => <span class="ten" role="timer" key={left}>{left > 59 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : left}</span>
const Beg = ({ left, say, one }) => (left > 125 ? W.favor.pantry.nocut : <><Ten left={left} />{say(left, one)}</>)
const only = ({ v, name }) => (v.can.length === 1 ? name(v.can[0]) : undefined)

// Clean tap-to-select + confirmation (no flaky pointer dragging!). Tapping highlights the slip & shakes the victim's phone.
export function Hold(g) {
  const { v, act, name, me, mail, person, hover, offset } = g
  const r = v.round, opts = v.risk, safe = opts.filter((x) => !v.can.includes(x)), [cut, setCut] = useState(null), [ask, setAsk] = useState(null), back = r.kind === 'back', nobody = v.people.every((p) => p.alive)
  const pantryLeft = useLeft(r.aside?.until, offset), begLeft = useLeft(v.opens, offset), wait = pantryLeft > 0 || begLeft > 0, at = when(g)
  const over = useRef(null)
  const above = (id) => { if (over.current !== id) { over.current = id; hover(id) } }
  const doCut = (id) => { if (cut || wait || safe.includes(id)) return; setCut(id); setAsk(null); play('chop'); buzz([20, 30, 120]); setTimeout(async () => { const x = await act({ t: 'cut', who: id }); if (x?.no) setCut(null) }, 650) }
  const yours = W.deal.yours(v.mine.deals || {}, name), saidLine = v.gotYou && !back ? W.knife.said(v.gotYou.said.length, v.gotYou.meant) : ''
  useEgg(g, begLeft, pantryLeft > 0)
  return (
    <Spot k="board" top={<><Big>{back ? W.knife.backBig : W.knife.big(v.can.map(name))}</Big>
      {safe.length > 0 && <p class="lead">{W.knife.mitt(safe.map(name))}</p>}
      {saidLine && <p class="lead">{saidLine}</p>}
      {yours && <p class="lead">{yours}</p>}
      {at && <p class="lead">{W.slow.cutBy(at)}</p>}</>}
      foot={ask === 'hand' ? <div class="sure"><p>{W.knife.handWarn(nobody, v.can.map(name))}</p><Btn k="ink" onClick={() => act({ t: 'hand' })}>{W.knife.handYes}</Btn><Btn onClick={() => setAsk(null)}>{W.knife.no}</Btn></div>
        : ask ? <div class="sure"><p>{W.knife.sure(name(ask))}</p><Btn k="red" onClick={() => doCut(ask)}>{W.knife.cut(name(ask))}</Btn><Btn onClick={() => { setAsk(null); above(null) }}>{W.knife.no}</Btn></div>
          : <Btn k="wide quiet" disabled={wait} onClick={() => setAsk('hand')}>{W.knife.hand}</Btn>}>
      <Inbox mail={mail} r={r} me={me} name={name} person={person} most={v.pace === 'days' ? 3 : 1} />
      <div class={'chop n' + Math.min(4, opts.length)}>
        {opts.map((id, i) => safe.includes(id)
          ? <div class="cutme safe" key={id}><Slip name={name(id)} tilt={tilts[i % 6]}><Worn v={v} id={id} person={person} /></Slip></div>
          : <button type="button" class={'cutme' + (cut === id ? ' cutting' : '') + (ask === id ? ' selected' : '')} disabled={wait} data-cut={id} key={id} onClick={() => { setAsk(id); above(id); buzz(18) }} aria-pressed={ask === id} aria-label={W.knife.cut(name(id))}><Slip name={name(id)} tilt={tilts[i % 6]}><Worn v={v} id={id} person={person} /></Slip><span class="half" aria-hidden="true"><Slip name={name(id)} tilt={tilts[i % 6]} /></span></button>)}
      </div>
      <div class="grip">
        {pantryLeft > 0 ? <p class="dragme beg">{W.risk.pantry}</p>
          : begLeft > 0 ? <p class="dragme beg"><Ten left={begLeft} />{W.knife.let(begLeft, only(g))}</p>
            : <p class="dragme">{W.knife.ready} {W.knife.tap}</p>}
        <div class={'blade poised' + (wait ? ' wait' : '') + (ask && ask !== 'hand' ? ' armed' : '')}><Knife /></div>
      </div>
    </Spot>
  )
}

export function SideHold(g) {
  const { v, act, name, offset } = g
  const r = v.round, opts = v.risk, safe = opts.filter((x) => !v.can.includes(x)), pantryLeft = useLeft(r.aside?.until, offset), begLeft = useLeft(v.opens, offset), wait = pantryLeft > 0 || begLeft > 0, at = when(g), mine = v.mine.chop, nobody = v.people.every((p) => p.alive)
  const of = g.on(r.knife).length, n = v.tapped?.[r.knife] || 0, [ask, setAsk] = useState(false)
  useEgg(g, begLeft, pantryLeft > 0)
  return <Spot k="board" top={<><Big>{W.sides.knife.big(v.can.map(name))}</Big>
    {safe.length > 0 && <p class="lead">{W.knife.mitt(safe.map(name))}</p>}
    <p class="lead">{pantryLeft > 0 ? W.risk.pantry : begLeft > 0 ? <><Ten left={begLeft} />{W.knife.let(begLeft, only(g))}</> : at ? W.sides.knife.by(at) : W.sides.knife.small}</p></>}
    foot={<>
      <p class="waiting">{mine ? W.sides.knife.tapped(mine === 'raccoon' ? 'raccoon' : name(mine)) + ' ' : ''}{W.sides.knife.of(n, of)}</p>
      {mine ? <p class="tiny">{W.sides.knife.change}</p> : !wait && <p class="tiny">{W.sides.knife.small}</p>}
      {ask ? <div class="sure"><p>{W.sides.knife.handWarn(nobody, v.can.map(name))}</p><Btn k="ink" onClick={() => { act({ t: 'hand' }); setAsk(false) }}>{W.knife.handYes}</Btn><Btn onClick={() => setAsk(false)}>{W.knife.no}</Btn></div>
        : <Btn k={'wide quiet' + (mine === 'raccoon' ? ' picked' : '')} disabled={wait} aria-pressed={mine === 'raccoon'} onClick={() => setAsk(true)}>{W.sides.knife.hand}</Btn>}</>}>
    <div class="sidechop">{opts.map((id) => safe.includes(id)
      ? <div class="sidepick safe" key={id}><SideCard g={g} id={id}><Worn v={v} id={id} person={g.person} /></SideCard></div>
      : <button type="button" class={'sidepick' + (mine === id ? ' picked' : '')} key={id} disabled={wait} aria-pressed={mine === id} onClick={() => { play('chop'); buzz([20, 30, 120]); act({ t: 'cut', who: id }) }}><SideCard g={g} id={id}><Worn v={v} id={id} person={g.person} /></SideCard><b class="cutword">{W.sides.knife.cut(name(id))}</b></button>)}</div>
  </Spot>
}

export function Risk(g) {
  const { v, name, me, over, offset, person } = g
  const r = v.round, S = W.isT(r.knife), my = S ? v.you.side : me, other = v.risk.filter((x) => x !== my)
  const pantryLeft = useLeft(r.aside?.until, offset), begLeft = useLeft(v.opens, offset), h = name(r.knife), mine = over === me, told = v.offers?.[r.knife]
  const safeMe = !v.can.includes(my), bare = !safeMe && other.length === 1 && !v.can.includes(other[0])
  const saidLine = v.gotYou && r.kind !== 'back' ? W.knife.said(v.gotYou.said.length, v.gotYou.meant) : ''
  useEffect(() => { if (mine) buzz([40, 30, 40]) }, [mine])
  useEgg(g, begLeft, pantryLeft > 0)
  if (S) return <Spot k="risk" top={<><Big>{safeMe ? W.sides.risk.mitt(h, W.list(v.can.map(name), 'or')) : bare ? W.sides.risk.bare(h, name(other[0])) : other.length === 1 ? W.sides.risk.big(h, name(other[0])) : W.sides.risk.any(h)}</Big>
    <p class="lead">{safeMe ? W.risk.mittSmall : <>{pantryLeft > 0 ? W.risk.pantry : begLeft > 0 ? <Beg left={begLeft} say={W.risk.ten} /> : W.risk.now(h)} {bare ? W.risk.bareSmall : W.sides.risk.small}</>}</p></>}>
    <div class="hanging">{!safeMe && <div class="swing"><Knife /></div>}<SideCard g={g} id={my} mine big><Worn v={v} id={my} person={person} /></SideCard></div>
    <p class="lead center">{W.sides.risk.tapped(v.tapped?.[r.knife] || 0, g.on(r.knife).length)}</p>
    {saidLine && <p class="lead center">{saidLine}</p>}
  </Spot>
  return <Spot k={'risk' + (mine ? ' hot' : '')} top={<><Big>{mine ? W.risk.over : safeMe ? W.risk.mitt(h, W.list(v.can.map(name), 'or')) : bare ? W.risk.bare(h, name(other[0])) : W.risk.big(h, other.length === 1 ? other.map(name) : [])}</Big>
    <p class="lead">{safeMe ? W.risk.mittSmall : <>{pantryLeft > 0 ? W.risk.pantry : begLeft > 0 ? <Beg left={begLeft} say={W.risk.ten} /> : over && !mine ? W.risk.overOther(name(over)) : W.risk.now(h)} {bare ? W.risk.bareSmall : ''} {told ? `${h} wrote “${W.deal.spare}”` : ''}</>}</p></>}>
    <div class="hanging">{!safeMe && <div class="swing"><Knife /></div>}<Slip name={name(me)} you tilt={-2}><Worn v={v} id={me} person={person} /></Slip></div>
    <Write g={g} to={r.knife} />
    {saidLine && <p class="lead center">{saidLine}</p>}
  </Spot>
}

export function Watch(g) {
  const { v, name, N, over, offset, open, person } = g
  const r = v.round, two = v.risk.length <= 3, pantryLeft = useLeft(r.aside?.until, offset), begLeft = useLeft(v.opens, offset), dead = !v.you.alive, told = v.offers?.[r.knife], h = name(r.knife), safe = v.risk.filter((x) => !v.can.includes(x))
  useEgg(g, begLeft, pantryLeft > 0)
  return <Spot k={dead ? 'trash' : 'table'} top={<><Big>{W.watch.big(h, v.can.map(name))}</Big>
    <p class="lead">{safe.length > 0 && W.knife.mitt(safe.map(name)) + ' '}{pantryLeft > 0 ? W.risk.pantry : begLeft > 0 ? <Beg left={begLeft} say={W.watch.ten} one={only(g)} /> : over ? W.risk.overOther(name(over)) : dead ? W.watch.dead : W.watch.small} {told ? `${h} wrote “${W.deal.spare}”` : ''}</p></>}
    foot={dead && <Btn k={'wide' + (v.you.canLeak ? ' red' : ' quiet')} onClick={() => open({ k: 'truth' })}><ReceiptIcon class="inline" /> {W.receipt.btn(v.you.canLeak)}</Btn>}>
    {two ? <div class="onboard">{v.risk.map((id, i) => <div class={'spotted' + (over === id ? ' hot' : '')}><Slip name={name(id)} tilt={tilts[i]}><Worn v={v} id={id} person={person} /></Slip>{over === id && <Knife class="over" />}</div>)}{!over && <Knife class="lying" />}</div> : over ? <div class="onboard"><div class="spotted hot"><Slip name={name(over)} tilt={-3} /><Knife class="over" /></div></div> : <div class="mid"><Knife class="lying" /></div>}
    {W.isT(r.knife) ? <p class="lead center">{W.sides.risk.tapped(v.tapped?.[r.knife] || 0, g.on(r.knife).length)}</p> : <Write g={g} to={r.knife} />}
    {dead && <TruthNow v={v} N={N} />}
  </Spot>
}

// For the Afterparty: this round's Receipts (lies first, otherwise real votes—never a boring "nobody lied" line).
export function TruthNow({ v, N }) {
  const t = v.truth?.[v.truth.length - 1]; if (!t || !t.saves) return null
  const all = Object.keys({ ...t.told, ...t.saves }).map((w) => ({ who: w, saved: t.saves[w] || null, broke: (t.told[w] || []).filter((x) => (t.sat ? t.sat[x] : x) !== t.saves[w]) }))
  const lies = all.filter((x) => x.broke.length)
  const list = lies.length ? lies : all.filter((x) => x.saved)
  if (!list.length) return null
  return <ul class="lies">{list.slice(0, 6).map((x) => <li>{W.fact(x, N)}</li>)}</ul>
}

// ---------- the Knife on the floor ----------
const Rules = ({ rows }) => <dl class="rules">{rows.map(([a, b]) => <div><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
export function Floor(g) {
  const { v, act, name, N, me, offset, mail, person, ours } = g
  const r = v.round, t = r.tie, S = r.kind === 'sides', last = r.kind === 'last', duel = r.kind === 'duel', in_ = t.who.some(ours), others = t.who.filter((x) => !ours(x)), three = t.who.length === 3, nobody = v.people.every((p) => p.alive), dead = !v.you.alive, seat = v.people.findIndex((p) => p.id === me)
  const wait = useLeft(v.opens, offset), lie = last && dead
  const F = S ? W.sides.floor : W.floor, them = (x) => (ours(x) ? (S ? 'your side' : 'you') : name(x)), rows = F.rules({ kind: r.kind, you: in_, third: t.third && them(t.third), nobody, safe: v.can ? r.up.filter((x) => !v.can.includes(x)).map(them) : [] })
  const big = duel ? W.floor.duel : t.dropped ? (in_ ? F.dropYou(name(t.dropped), name(others[0])) : ours(t.dropped) ? F.dropMe(W.list(t.who.map(name))) : W.floor.drop(name(t.dropped), W.list(t.who.map(name)))) : in_ ? (last && !r.tally ? W.floor.lastYou(name(others[0])) : F.tieYou(others.map(name))) : lie ? W.floor.dead : last && !r.tally ? W.floor.last(t.who.map(name)) : W.floor.tie(t.who.map(name))
  const who = in_ ? others[seat % others.length] : t.who[seat % t.who.length], card = !S && in_ && !v.mine.tap && !talking(g, who)
  const mineOf = S && in_ ? [v.tapped?.[v.you.side] || 0, g.on(v.you.side).length] : null
  return (
    <Spot k={lie ? 'trash floorish' : 'floor'} top={<><Big>{big}</Big>{lie ? <p class="lead">{W.floor.deadWhy(v.people.filter((p) => !p.alive).length)}</p> : <Rules rows={rows} />}{duel && <><p class="lead">{W.floor.first(v.stake)}</p><Score v={v} N={N} /></>}</>}
      foot={in_ && (v.mine.tap ? <p class="waiting big2">{W.floor.done} {S ? W.sides.floor.tapped(...mineOf) : W.floor.waiting(others.map(name))}</p> : <>
        <p class="tiny">{W.floor.talk} {S ? W.sides.floor.tap + ' ' : ''}{W.floor.noTap}</p>
        <div class="pair">{mixed(['grab', 'leave'], 'tap' + v.game + r.n).map((x) => <Btn k="ink" key={x} disabled={wait > 0} onClick={() => act({ t: 'tap', v: x })}>{W.floor[x]}</Btn>)}</div>
        {wait > 0 && <p class="waiting">{W.floor.wait} 0:{String(wait).padStart(2, '0')}</p>}</>)}>
      <div class={'tiles' + (three ? ' three' : card ? ' tight' : ' short') + (S ? ' ofsides' : '')}><div class="lino" /><Slip name={name(t.who[0])} you={ours(t.who[0])} tilt={three ? -2 : -5} class="left">{S && <Cloth t={t.who[0]} class="corner" />}</Slip><Knife class="onfloor" /><Slip name={name(t.who[1])} you={ours(t.who[1])} tilt={three ? 2 : 4} class="right">{S && <Cloth t={t.who[1]} class="corner" />}</Slip>{three && <Slip name={name(t.who[2])} you={ours(t.who[2])} tilt={-1.5} class="mid3">{S && <Cloth t={t.who[2]} class="corner" />}</Slip>}</div>
      <div class="under2">
        {!S && (!in_ || !v.mine.tap) && <Write g={g} to={who} />}
        {lie && <ul class="lies">{t.who.map((id) => <li>{W.floor.record(name(id), v.liars?.[id]?.said || 0, v.liars?.[id]?.meant || 0)}</li>)}</ul>}
        {in_ && !duel && <Inbox mail={mail} r={r} me={me} name={name} person={person} />}</div>
    </Spot>
  )
}
export const Score = ({ v, N }) => <p class="score">{Object.entries(v.duel.score).map(([id, n]) => <span><b>{n}</b> {id === 'raccoon' ? 'Raccoon' : N(id, true)}</span>)}</p>

export function tieLine(r, me, name, ours = (x) => x === me) {
  const t = r.tie, g = t.grab || t.who.filter((x) => t.taps?.[x] === 'grab'), l = t.who.filter((x) => !g.includes(x)), S = W.isT(t.who[0]), n = (x) => (!S && ours(x) ? 'You' : name(x)), you = t.who.some(ours)
  return t.who.length === 3 && g.length !== 1 ? W.floor.result.three([...g.filter(ours), ...g.filter((x) => !ours(x))].map(n)) : g.length === 1 ? W.floor.result.one(n(g[0]), l.map((x) => (!S && ours(x) ? 'you' : name(x)))) : g.length ? (you ? W.floor.result.allYou : W.floor.result.all) : you ? W.floor.result.bothYou : W.floor.result.both
}
export function FloorShow({ v, round: r = v.round, name, me, done, rings, ours = (x) => x === me }) {
  const t = r.tie, S = W.isT(t.who[0]), last = r.kind === 'last', three = t.who.length === 3, [on, set] = useState(false), grab = t.grab || t.who.filter((x) => t.taps?.[x] === 'grab'), it = grab[0], shown = t.how === 'one', you = t.who.some(ours)
  useEffect(() => { const a = setTimeout(() => { set(true); buzz([30, 40, 90]); if (!last && shown && rings(it)) play('shing') }, 1500), b = setTimeout(done, last ? 5200 : 4600); return () => { clearTimeout(a); clearTimeout(b) } }, [])
  const pairNames = t.who.map((x) => (!S && ours(x) ? 'You' : name(x)))
  const what = last ? '' : shown ? (S ? W.sides.floor.gets(name(it), ours(it)) : W.floor.gets(it === me ? null : name(it))) : t.mitt ? W.floor.mitt(ours(t.third) ? (S ? 'your side' : 'you') : name(t.third)) : t.how === 'both' ? (S ? W.sides.floor.safe(name(t.third), you, ours(t.third)) : W.floor.safe(t.third === me ? null : name(t.third), pairNames, you, t.third === me)) : W.floor.his
  return <Spot k="floor" top={<><Big>{on ? tieLine(r, me, name, ours) : W.floor.show}</Big><p class="lead">{on ? what : '\u00a0'}</p></>} foot={<Btn k="wide" disabled={!on} onClick={done}>Okay</Btn>}>
    <div class={'tiles' + (three ? ' three' : '') + (S ? ' ofsides' : '')}><div class="lino" />{t.who.map((id, i) => <Slip name={name(id)} you={ours(id)} tilt={three ? [-2, 2, -1.5][i] : [-5, 4, -2][i]} class={['left', 'right', 'mid3'][i]}>{S && <Cloth t={id} class="corner" />}{on && <span class={'tag ' + (grab.includes(id) ? 'grab' : 'leave')}>{S ? W.sides.floor.tag(grab.includes(id), t.grabs?.[id] || 0, t.of?.[id] || 0) : grab.includes(id) ? 'grabbed it' : 'left it'}</span>}</Slip>)}<Knife class="onfloor" /></div></Spot>
}
export function Point({ v, act, name, N, me }) {
  const r = v.round, ok = v.ready?.includes(me)
  return <Spot k="floor" top={<><Big>{tieLine(r, me, name)}</Big><p class="lead">{r.tie.how === 'one' ? W.floor.point.one(N(r.tie.grab[0])) : W.floor.point[r.tie.how]}</p><Score v={v} N={N} /></>} foot={<Btn k="go wide" disabled={ok} onClick={() => act({ t: 'next' })}>{ok ? W.floor.waiting([name(r.up.find((x) => x !== me))]) : W.floor.next}</Btn>}><div class="mid"><Raccoon mood={r.tie.how === 'raccoon' ? 'grin' : 'oops'} /></div></Spot>
}

// ---------- the raccoon has the Knife ----------
export function Boss(g) {
  const { v, act, name, N, open, ours } = g
  const r = v.round, S = r.kind === 'sides', dead = !v.you.alive
  const why = r.dropped ? W.raccoon.why.dropped(N(r.dropped, true)) : r.handed ? W.raccoon.why.handed(N(r.handed, true)) : r.unused ? (S ? W.sides.raccoon.split(name(r.unused)) : W.raccoon.why.unused(N(r.unused, true))) : r.tie?.who.length === 3 ? W.raccoon.why.three((r.tie.grab || []).length) : W.raccoon.why.tie(r.tie?.who.some(ours), r.tie?.mitt)
  const n = {}
  useEffect(() => { if (dead) play('chitter') }, [])
  if (dead) for (const x of Object.values(v.orders || {})) n[x] = (n[x] || 0) + 1
  const up = v.can.some(ours), others = v.can.filter((x) => !ours(x))
  if (dead) return <Spot k="trash" top={<><Big>{W.raccoon.dead}</Big><p class="lead">{W.raccoon.deadSmall(why)}</p></>} foot={morgue(g) && <Btn k="wide" onClick={() => open({ k: 'talk', to: 'dead' })}>Afterparty chat</Btn>}>
    <div class="bossrow"><Raccoon mood="boss" vest afterparty paws={false} /><Knife class="his" /></div>
    <div class="picks">{mixed(v.can, 'boss' + v.game + r.n).map((id) => <Btn k={v.mine.order === id ? 'red' : ''} aria-pressed={v.mine.order === id} onClick={() => act({ t: 'order', who: id })}>{name(id)}{n[id] ? <b class="dot">{n[id]}</b> : null}</Btn>)}</div></Spot>
  return <Spot k={up ? 'risk' : 'table'} top={<><Big>{up ? (v.can.length > 3 ? W.raccoon.youAll : S ? W.sides.raccoon.you(others.map(name)) : W.raccoon.you(others.map(name))) : W.raccoon.living}</Big><p class="lead">{(S ? W.sides.raccoon : W.raccoon).small(why)}{up ? '' : ' ' + W.raccoon.livingSmall(v.can.map(name))}</p></>}>
    <div class="bossrow"><Raccoon mood="boss" paws={false} /><Knife class="his" /></div>
    <Write g={g} to="dead" /></Spot>
}
