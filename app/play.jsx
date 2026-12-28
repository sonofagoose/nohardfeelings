// The whole game on one phone. Which screen you see depends on what's happening and which side of it you're on.
import { useState, useEffect, useRef } from 'preact/hooks'
import * as W from '../game/words.js'
import { Raccoon, Magnet, Favor, ReceiptIcon } from './art.jsx'
import { Big, Btn, Clock, Cloth, Spot, buzz, holding, useLeft } from './bits.jsx'
import { Lobby, Read, Intro } from './before.jsx'
import { Boss, Count, Deal, FlipShow, Floor, FloorShow, Hold, Last, Outside, Point, Risk, Save, SideCut, SideHold, Watch, Wrong } from './round.jsx'
import { After, End, Rest } from './after.jsx'
import { Happened, Sheets } from './sheets.jsx'
import { knowsRules, seenIn, keepSeen } from './net.js'
import { play } from './sound.js'
import { TapMe, useTaps } from './taps.jsx'

// Is there something this person hasn't done yet?
// Before the Flip: living voters (or the cut side). After the Flip and at the end: the Afterparty.
export const owes = (v) => {
  const r = v?.round, me = v?.you.id, side = v?.you.alive ? v.you.side : null, ours = (x) => x === me || (!!side && x === side)
  if (!r) return false
  const canVote = r.kind === 'last' ? !v.you.alive : r.kind === 'back' ? true : r.flipped ? !v.you.alive : v.you.alive && (!r.side || side === r.side)
  return (v.stage === 'save' && canVote && !v.mine.save) || (v.stage === 'floor' && r.tie.who.some(ours) && !v.mine.tap) || (v.stage === 'knife' && ours(r.knife) && !v.mine.chop) || (v.stage === 'raccoon' && !v.you.alive && !v.mine.order) || (v.stage === 'after' && !!v.canPick && !v.mine.pick)
}

export function Play({ conn, onLeave, site, friend }) {
  const [st, setSt] = useState(null), [sheet, open] = useState(null), [toast, setToast] = useState(null), [oops, setOops] = useState(null), [gap, setGap] = useState(null), [did, setDid] = useState(null), [leaked, setLeaked] = useState(null)
  const [seen, setSeen] = useState(() => seenIn(conn))
  const heard = useRef(null), fed = useRef(null), leakRef = useRef(null), sheetRef = useRef(null), eyes = useRef(seen.eyes || null), back = useRef(true), status = useRef('')
  sheetRef.current = sheet
  useEffect(() => conn.sub(setSt), [conn])
  const v = st?.view, mail = st?.mail || [], taps = useTaps(conn, !!v && !conn.look && (v.days || v.pace === 'slow' || v.you.far) && !['lobby', 'over'].includes(v.stage))
  status.current = st?.status
  const mark = (...ks) => setSeen((s) => { const n = { ...s, eyes: eyes.current }; for (const x of ks) n[x] = 1; keepSeen(conn, n); return n })
  const act = async (a) => { const r = await conn.act(a); if (r?.no) { setOops(W.nopes[r.no] || W.nopes.odd); setTimeout(() => setOops(null), 3200) } return r }

  // Somebody wrote to you.
  useEffect(() => {
    if (!v) return
    const top = mail[mail.length - 1]?.i ?? -1, h = heard.current
    heard.current = { game: v.game, i: top }
    if (!h || h.game !== v.game) return
    const m = mail.filter((x) => x.i > h.i && x.from !== v.you.id).pop(); if (!m) return
    const at = m.to === 'dead' ? 'dead' : m.to === 'all' ? 'all' : m.from
    if (sheetRef.current?.k === 'talk' && sheetRef.current.to === at) return
    setToast({ ...m, at }); if (m.to === v.you.id) play('psst')
  }, [mail, v?.game])

  // Somebody did somebody a favor. Everybody's phone says so (Pantry renders in Aside directly so there's never a duplicate banner).
  useEffect(() => {
    if (!v) return
    const n = v.feed.length, was = fed.current; fed.current = { game: v.game, n }
    if (!was || was.game !== v.game || n <= was.n) return
    const e = v.feed.slice(was.n).filter((x) => (x.k === 'favor' && !(x.f === 'pantry' && v.stage === 'knife' && v.round?.aside)) || x.k === 'shine').pop()
    if (e) setDid({ ...e, key: v.game + ':' + n, until: Date.now() + 8000 })
  }, [v?.feed.length, v?.game])
  useEffect(() => setDid(null), [v?.game, v?.round?.n]) // it was news. Now it's last round.

  // Somebody in the Afterparty dropped a verified Receipt mid-game!
  useEffect(() => {
    if (!v) return
    const list = v.leaks || [], n = list.length, was = leakRef.current
    leakRef.current = { game: v.game, n }
    if (!was || was.game !== v.game || n <= was.n) return
    const item = list[n - 1]
    if (item) setLeaked({ ...item, key: v.game + ':' + n, until: Date.now() + 11000 })
  }, [v?.leaks?.length, v?.game])
  useEffect(() => setLeaked(null), [v?.game])

  // Phone in your pocket for a minute or more? Then it knows where you stopped looking.
  useEffect(() => {
    if (!v || conn.look || document.visibilityState === 'hidden') return
    const now = Date.now(), e = eyes.current
    if (e && e.game === v.game && v.stage !== 'lobby' && now - e.at > 60e3 && v.feed.length > e.i) setGap(e.i)
    eyes.current = { game: v.game, at: now, i: v.feed.length }; back.current = false
    keepSeen(conn, { ...seen, eyes: eyes.current })
  }, [v])
  useEffect(() => {
    let last = Date.now()
    const beat = setInterval(() => { const now = Date.now(); if (eyes.current && !back.current && status.current === 'on' && document.visibilityState !== 'hidden' && now - last < 9000) eyes.current.at = now; last = now }, 4000)
    const look = () => { if (document.visibilityState !== 'hidden') back.current = true; else keepSeen(conn, { ...seenIn(conn), eyes: eyes.current }) }
    document.addEventListener('visibilitychange', look); addEventListener('pagehide', look)
    return () => { clearInterval(beat); document.removeEventListener('visibilitychange', look); removeEventListener('pagehide', look) }
  }, [])

  useWake(v && v.pace !== 'days' && !['lobby', 'over'].includes(v?.stage))
  const mine = v?.you.id, r = v?.round, side = v?.you.alive ? v.you.side : null, ours = (x) => x === mine || (!!side && W.isT(x) && x === side)
  const holder = v?.stage === 'knife' && ours(r?.knife), risky = v?.stage === 'knife' && !!v.risk?.some(ours)
  // while he's counting or flipping, nothing else on this phone gets to give it away
  const hush = v && !['lobby', 'read', 'rest'].includes(v.stage) ? playing(v, seen) : null
  useEffect(() => { if (hush) setToast(null) }, [!!hush])
  useEffect(() => { if (!toast || hush) return; if (toast.to === mine) buzz(40); const t = setTimeout(() => setToast(null), 6500); return () => clearTimeout(t) }, [toast, !!hush])
  useEffect(() => { if (hush) return; if (holder) buzz([60, 40, 160]); else if (risky) buzz([30, 30, 30, 30, 200]) }, [holder, risky, !hush])
  // Time's nearly up and it's waiting on you: your phone knocks, and everybody finds out whose it is.
  const late = v && !v.hold && !['days', 'slow'].includes(v.pace) && v.stage !== 'after' && owes(v) ? v.due : null
  useEffect(() => {
    if (!late) return
    const left = late - Date.now() - (st.offset || 0), t = [20e3, 10e3, 4e3].filter((x) => x < left).map((x) => setTimeout(() => { play('knock'); buzz([60, 80, 60, 80, 60]) }, left - x))
    return () => t.forEach(clearTimeout)
  }, [late])
  // The count's the count, so whatever you had open gets out of the way. What you were typing keeps.
  useEffect(() => { if (sheetRef.current && !['menu', 'how', 'book', 'keep', 'kick', 'magnet'].includes(sheetRef.current.k)) open(null) }, [v?.game, r?.n, !!r?.tally, !!r?.tie?.how, v?.stage === 'over'])
  // the raccoon made you switch sides: your phone says so, out loud
  const where = useRef(null)
  useEffect(() => { const was = where.current; where.current = side ? { game: v.game, side } : null; if (was && side && was.game === v.game && was.side !== side) { setOops(W.sides.movedYou(W.SIDE[side])); buzz([60, 60, 200]); const t = setTimeout(() => setOops(null), 6000); return () => clearTimeout(t) } }, [side, v?.game])
  // back from wandering off, or from saying bye
  const strayed = v?.people.find((p) => p.id === mine), stray = strayed && (strayed.away || strayed.left) && !['lobby', 'over'].includes(v.stage)
  useEffect(() => { if (stray && !conn.look) conn.act({ t: 'wave' }) }, [stray])

  if (!st) return <Plain>…</Plain>
  if (st.no) return <Plain big={W.nopes[st.no] || W.nopes.gone} mood="oops"><Btn k="ink" onClick={() => onLeave()}>Okay</Btn></Plain>
  if (st.waiting) return <Plain big={st.waiting === 'door' ? W.late.waiting : W.phone.waiting} mood="idle" />
  if (!v) return <Plain big={st.status === 'off' ? W.nopes.net : 'Getting you back into the game.'} />
  holding(v.you.id)

  // a side's name is its name, and it's whoever's still alive on it
  const person = Object.fromEntries(v.people.map((p) => [p.id, p])), name = (id) => W.SIDE[id] || person[id]?.name || 'Someone'
  const N = (id, cap) => (id === mine ? (cap ? 'You' : 'you') : name(id)), on = (id) => (W.isT(id) ? v.people.filter((p) => p.alive && p.side === id).map((p) => p.id) : [id])
  const k = (w, n = r?.n) => `${v.game}:${n}:${w}`
  const last = mail[mail.length - 1]?.i ?? -1, readTo = seen.mail?.game === v.game ? seen.mail.i : 0, unread = mail.filter((m) => m.from !== mine && m.i >= readTo).length
  const allRead = () => setSeen((s) => { const n = { ...s, mail: { game: v.game, i: last + 1 }, eyes: eyes.current }; keepSeen(conn, n); return n })
  // Who you could say it to. Nearly always that's everybody. Over days you're all wherever you are, and on any night one of you might be at work.
  const inRoom = (id) => v.pace !== 'days' && !!person[id] && !person[id].far
  const near = inRoom(mine) && v.people.some((p) => p.id !== mine && !p.left && inRoom(p.id)), by = (id) => near && inRoom(id)
  const spread = near && v.pace === 'slow' // more than twelve still in, so they're all over the house
  // A sound comes out of the phone it's about. If that phone isn't in the room, or whoever's it is is pretend, one that is makes it instead. Practice only has the one.
  const here = v.people.filter((p) => p.here && !p.pretend && !p.left && inRoom(p.id)), speaker = (here.find((p) => p.host) || here[0])?.id
  const rings = (...ids) => { const all = ids.flatMap(on); return !!v.practice || !near || all.includes(mine) || (speaker === mine && !all.some((x) => here.some((p) => p.id === x))) }
  // with the Knife in your hand, or yours on the floor, what they're saying to you is already on the page
  const heardIt = toast?.to === mine && !['got', 'deal', 'ask'].includes(toast.k) && (holder || (v.stage === 'floor' && r.kind !== 'duel' && r.tie.who.some(ours)))
  const over = v.stage === 'knife' ? st.over || null : null, hover = (id) => conn.hover?.(id)
  const caughtUp = () => { setGap(null); mark(...v.rounds.flatMap((x) => ['wrong', 'flip', 'count', 'floor', 'floor2', 'floor3', 'tcut', 'deal'].map((w) => k(w, x.n)))) }
  const g = { v, st, act, open, name, N, person, me: mine, ours, on, mail, conn, mark, seen, k, near, by, spread, rings, over, hover, gap, setGap, caughtUp, site, offset: st.offset, friend, taps, TapMe: taps.is ? <TapMe taps={taps} open={open} /> : null }
  const stage = v.stage === 'save' && r.kind === 'last' ? 'votes' : v.stage !== 'after' ? v.stage : v.duel ? 'again' : v.next === 'last' ? 'end' : 'after'
  // your favor's in your pocket until you do it for somebody, or you're cut
  const fav = person[mine]?.favor, pocket = fav && !fav.used && !fav.lost && v.you.alive && r && (['cut', 'back', 'sides'].includes(r.kind) ? ['save', 'knife', 'floor', 'raccoon', 'after'].includes(v.stage) : r.kind === 'last' && v.stage === 'save' && ['magnet', 'glue', 'tape'].includes(fav.k))
  const whose = v.stage === 'knife' ? (holder ? 'You have' : `${name(r.knife)} has`) : v.stage === 'floor' ? (r.tie.who.some(ours) ? 'You have' : 'They have') : v.stage === 'raccoon' ? (v.you.alive ? 'Afterparty has' : 'You have') : r?.cut === mine ? 'You have' : `${name(r?.cut)} has`
  const slow = v.pace === 'days' || v.pace === 'slow'
  return (
    <div class={'app' + (v.people.length > 9 ? ' many' : '')}>
      {v.stage !== 'lobby' && <header class={'bar' + (hush ? ' hush' : '')}>
        {!['over', 'read'].includes(v.stage) && <Clock v={v} offset={st.offset} stage={stage} whose={whose} />}
        <span class="tools">
          {v.sides && side && v.stage !== 'read' && <button type="button" class="chip mycloth" onClick={() => { open({ k: 'people' }); allRead() }} aria-label={W.sides.deal.chip(name(side))}><Cloth t={side} /></button>}
          {pocket && <button type="button" class="chip fav" onClick={() => open({ k: 'favor' })} aria-label={`${W.favor.chip}: ${W.favor.short[fav.k]}`}><Favor k={fav.k} /></button>}
          {!v.you.alive && !['over', 'read'].includes(v.stage) && <button type="button" class={'chip receipts' + (v.you.canLeak ? ' armed' : '')} onClick={() => open({ k: 'truth' })} aria-label={W.receipt.chip}><ReceiptIcon /><span>{W.receipt.chip}</span>{v.you.canLeak && <b class="dot">1</b>}</button>}
          <button type="button" class="chip" onClick={() => { open({ k: 'people' }); allRead() }} aria-label={`${W.notes.chip}${unread ? `, ${unread} new` : ''}`}>{W.notes.chip}{unread > 0 && <b class="dot">{unread}</b>}</button>
          <button type="button" class="chip" onClick={() => open({ k: 'menu' })} aria-label="Menu">•••</button>
        </span>
      </header>}
      {st.status === 'off' && <p class="strip" role="status">{W.nopes.net}</p>}
      {v.trial && !hush && <p class="strip" role="status">{W.trial.strip}</p>}
      {gap !== null && !slow && v.stage !== 'over' && <button type="button" class="strip" onClick={() => { open({ k: 'gone', from: gap }); setGap(null) }}>{W.slow.strip} <u>{W.slow.missed}</u></button>}
      <Asks {...g} />
      {leaked && !hush && <Leaked key={leaked.key} item={leaked} g={g} done={() => setLeaked(null)} />}
      {did && !hush && <Did key={did.key} e={did} g={g} done={() => setDid(null)} />}
      {!hush && r?.aside && v.stage === 'knife' && <Aside key={r.aside.until} g={g} />}
      <Screen {...g} slow={slow} />
      {toast && !hush && !heardIt && <button type="button" class="toast" role="status" onClick={() => { setToast(null); allRead(); open({ k: 'talk', to: toast.at }) }}><Magnet m={person[toast.from]?.magnet} /><span><b>{name(toast.from)}{toast.at === 'dead' ? ' to the Afterparty' : ''}: </b>{toast.k === 'got' && <b>“{W.notes.got}” </b>}{toast.text}</span></button>}
      {oops && <p class="oops" role="alert">{oops}</p>}
      {v.hold && <div class="shade hold"><div class="sheet"><Raccoon mood="boss" /><h2>{v.hold.by ? W.hold.on(N(v.hold.by, true)) : W.hold.nobody}</h2><Btn k="ink wide" onClick={() => act({ t: 'unhold' })}>{W.hold.go}</Btn></div></div>}
      {sheet && <Sheets {...g} sheet={sheet} close={() => open(null)} onLeave={onLeave} />}
    </div>
  )
}
export const Plain = ({ big, mood, children }) => <Spot k="lid" top={big ? <Big>{big}</Big> : null} foot={big ? children : null}><div class="mid"><Raccoon mood={mood} /></div></Spot>

// Keep the screen on while it's going.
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
function Asks({ v, act, name, me, open, person }) {
  return <>
    {v.you.light && <div class="ask one" role="alert"><Favor k="light" /><p><b>{W.favor.light.big}</b></p><Btn k="ink" onClick={() => open({ k: 'light' })}>{W.favor.light.pick}</Btn></div>}
    {person[me]?.tape && <div class="ask taped" role="status"><Favor k="tape" /><p><b>{W.favor.taped}</b> {W.favor.tapedSmall(v.round?.kind === 'last')}</p></div>}
    {v.you.ask && <div class="ask" role="alert"><p>{W.room.ask}</p><Btn k="ink" onClick={() => act({ t: 'far', v: false })}>{W.room.yes}</Btn><Btn onClick={() => act({ t: 'far', v: true })}>{W.room.no}</Btn></div>}
    {v.doors.map((d) => <div class="ask" role="alert"><p>{W.late[d.ends ? 'ends' : 'door'](d.name)}</p><Btn k="ink" onClick={() => act({ t: 'door', id: d.id, ok: true })}>{W.late.yes}</Btn><Btn onClick={() => act({ t: 'door', id: d.id, ok: false })}>{W.late.no}</Btn></div>)}
    {v.claims.filter((c) => c.by !== me).map((c) => <div class="ask" role="alert"><p>{c.seat === me ? W.phone.askYou : c.by ? W.friend.ask(name(c.by), name(c.seat)) : W.phone.ask(name(c.seat))}{c.mine && ' ' + W.phone.more}</p>{!c.mine && <Btn k="ink" onClick={() => act({ t: 'claim', id: c.id, ok: true })}>{c.seat === me ? W.phone.yesYou : W.phone.yes}</Btn>}<Btn onClick={() => act({ t: 'claim', id: c.id, ok: false })}>{c.seat === me ? W.phone.noYou : W.phone.no}</Btn></div>)}
  </>
}

// Anytime Afterparty Receipt drop: stamped red banner blasted onto every phone.
function Leaked({ item, g, done }) {
  const { N, me, rings } = g, exposed = item.who === me && item.by !== me
  useEffect(() => {
    if (exposed) { play('womp'); buzz([90, 50, 90]) }
    else if (rings(item.who)) play(item.broke?.length ? 'womp' : 'ding')
    const t = setTimeout(done, Math.max(0, item.until - Date.now()))
    return () => clearTimeout(t)
  }, [])
  return (
    <button type="button" class={'leaked-banner' + (exposed ? ' exposed' : '')} role="alert" onClick={done}>
      <span class="stamp">{W.receipt.badge}</span>
      <span class="leaked-body">
        <small>{W.receipt.by(N(item.by, true))} · {W.know.round(item.n)}</small>
        <b>{W.fact(item, N)}</b>
        {exposed && <em>{W.receipt.exposed}</em>}
      </span>
    </button>
  )
}

// Somebody did somebody a favor: who, what, and what comes of it. It comes out of the phone of whoever did it.
function Did({ e, g, done }) {
  const { N, v, me, rings } = g
  useEffect(() => { if (e.k === 'favor' && rings(e.who)) play(e.f === 'butter' ? 'drop' : 'favor'); if (e.to === me) buzz([40, 40, 120]); const t = setTimeout(done, Math.max(0, e.until - Date.now())); return () => clearTimeout(t) }, [])
  const line = e.k === 'shine' ? W.favor.light.looking(N(e.who, true), e.round) : W.favor.did(e.f, N(e.who, true), N(e.to))
  return <button type="button" class="favdid" role="status" onClick={done}><Favor k={e.k === 'shine' ? 'light' : e.f} /><span><b>{line}</b>{e.k === 'favor' && ' ' + W.favor.then(e.f, N(e.to), v.round?.kind === 'last', v.pace === 'days', !!e.back)}</span></button>
}
// Two people are in the pantry. Single clean banner (no duplicate Did) with unified countdown.
function Aside({ g }) {
  const { v, name, N, me, offset, rings } = g, a = v.round.aside, left = useLeft(a.until, offset), mine = [a.who, a.with].includes(me)
  useEffect(() => { if (rings(a.by || a.who)) play('favor'); if (mine) buzz([40, 40, 120]) }, [])
  if (!left) return null
  const by = a.by ? N(a.by, true) : null
  return <p class="strip aside" role="status"><Favor k="pantry" /><span><b>{mine ? W.favor.pantry.you(name(a.who === me ? a.with : a.who), v.pace === 'days', by) : W.favor.pantry.them(name(a.who), name(a.with), by)}</b> {!mine && (left > 99 ? W.favor.pantry.long : W.favor.pantry.small)}</span> <span class="count">{left > 99 ? '' : `${left}s`}</span></p>
}

// Some things play out by themselves, once each, before you're shown what to do about them.
function playing(v, seen) {
  const r = v.round; if (!r) return null
  const saw = (w, n = r.n) => seen[`${v.game}:${n}:${w}`], fl = (x) => 'floor' + (x.tie?.i > 1 ? x.tie.i : '')
  if (r.kind === 'sides' && r.n === 1 && v.stage === 'save' && !saw('deal')) return { k: 'deal', n: r.n }
  const o = r.side ? v.rounds.find((x) => x.n === r.outer) : null
  if (o?.tie?.how && !saw(fl(o), o.n)) return { k: fl(o), n: o.n, round: o }
  if (o && !saw('tcut', o.n)) return { k: 'tcut', n: o.n, round: o }
  if (v.flipped && v.flipRound === r.n && v.stage === 'save' && !saw('flip')) return { k: 'flip', n: r.n, round: r }
  const k = r.kind === 'back' && v.stage === 'save' && !saw('wrong') ? 'wrong' : r.tally && !saw('count') ? 'count' : r.tie?.how && r.kind !== 'duel' && !saw(fl(r)) ? fl(r) : null
  return k && { k, n: r.n, round: r }
}
function Screen(g) {
  const { v, me, seen, mark, k, gap, caughtUp, slow } = g, r = v.round, once = (w) => !seen[`${v.game}:${w}`], did = (w) => () => mark(`${v.game}:${w}`)
  if (v.stage === 'lobby') return <Lobby {...g} />
  if (v.stage === 'read') return <Read {...g} />
  if (!v.you.alive && v.stage !== 'over' && (v.you.late || v.you.died?.how === 'wander') && once('late')) return <Spot k="trash" top={<><Big>{v.you.late ? W.late.big : W.late.wandered}</Big><p class="lead">{W.late.small}</p></>} foot={<Btn k="go wide" onClick={did('late')}>{W.late.ok}</Btn>}><div class="mid"><Raccoon mood="grin" vest afterparty /></div></Spot>
  if (!v.duel && v.stage !== 'over' && !knowsRules()) return <Intro n={v.people.length} done={() => { knowsRules(true); did('intro')() }} />
  if (gap !== null && slow && v.stage !== 'over') return <Spot k={v.you.alive ? 'table' : 'trash'} top={<Big>{W.slow.gone}</Big>} foot={<Btn k="go wide" onClick={caughtUp}>{W.slow.ok}</Btn>}><Happened {...g} feed={v.feed.slice(gap)} /></Spot>
  if (v.stage === 'rest') return <Rest {...g} />
  const show = playing(v, seen)
  g.conn.showing = show && (() => mark(k(show.k, show.n)))
  if (show) { const It = show.k.startsWith('floor') ? FloorShow : { wrong: Wrong, flip: FlipShow, count: Count, deal: Deal, tcut: SideCut }[show.k]; return <It {...g} round={show.round || r} key={k(show.k, show.n)} done={() => mark(k(show.k, show.n))} /> }
  if (v.stage === 'over') return <End {...g} />
  if (v.stage === 'save' && r.kind === 'last') return <Last {...g} key={k('last')} />
  if (v.stage === 'save') return r.side && !r.flipped && v.you.alive && v.you.side !== r.side ? <Outside {...g} key={k('outside')} /> : <Save {...g} key={k('save')} />
  if (v.stage === 'floor') return <Floor {...g} key={k('floorplay')} />
  if (v.stage === 'knife' && W.isT(r.knife)) return g.ours(r.knife) ? <SideHold {...g} key={k('hold')} /> : v.risk.some(g.ours) ? <Risk {...g} key={k('risk')} /> : <Watch {...g} key={k('watch')} />
  if (v.stage === 'knife') return r.knife === me ? <Hold {...g} key={k('hold')} /> : v.risk.includes(me) ? <Risk {...g} key={k('risk')} /> : <Watch {...g} key={k('watch')} />
  if (v.stage === 'raccoon') return <Boss {...g} key={k('boss')} />
  if (v.stage === 'after') return v.duel ? <Point {...g} /> : <After {...g} key={k('after')} />
  return <Plain big="One second." />
}
